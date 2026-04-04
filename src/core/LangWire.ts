import { z } from "zod";
import { AnthropicAdapter } from "../adapters/AnthropicAdapter";
import { buildSystemPrompt } from "../prompts/system";
import type {
  ChatResponse,
  ConversationExport,
  LangWireConfig,
  LangWireStats,
  Message,
  WordRecord
} from "../types";
import { WordTracker } from "./WordTracker";

const correctionSchema = z.object({
  original: z.string(),
  fixed: z.string(),
  explanation: z.string()
});

const chatResponseSchema = z.object({
  message: z.string(),
  correction: correctionSchema.nullable().optional(),
  newWords: z.array(z.string()),
  encouragement: z.string().optional(),
  hint: z.string().optional()
});

const conversationExportSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string()
    })
  ),
  stats: z.object({
    totalMessages: z.number().int().nonnegative(),
    totalCorrections: z.number().int().nonnegative(),
    mistakeCounts: z.record(z.string(), z.number().int().nonnegative()),
    recentNoCorrectionStreak: z.number().int().nonnegative()
  }),
  wordRecords: z.array(
    z.object({
      word: z.string(),
      lang: z.string(),
      seenCount: z.number().int().nonnegative(),
      lastSeen: z.string()
    })
  )
});

const CEFR_ORDER: Array<LangWireConfig["level"]> = ["A1", "A2", "B1", "B2", "C1", "C2"];

function getNextLevel(level: LangWireConfig["level"]): LangWireConfig["level"] | null {
  const index = CEFR_ORDER.indexOf(level);
  if (index < 0 || index >= CEFR_ORDER.length - 1) {
    return null;
  }
  return CEFR_ORDER[index + 1];
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export class LangWire {
  private readonly adapter: AnthropicAdapter;
  private readonly wordTracker: WordTracker;
  private systemPrompt: string;
  private config: LangWireConfig;
  private messages: Message[] = [];
  private totalMessages = 0;
  private totalCorrections = 0;
  private readonly mistakeCounts = new Map<string, number>();
  private recentNoCorrectionStreak = 0;

  constructor(config: LangWireConfig) {
    this.config = config;
    this.adapter = new AnthropicAdapter(config.apiKey);
    this.wordTracker = new WordTracker();
    this.systemPrompt = buildSystemPrompt(config);
  }

  async chat(userMessage: string): Promise<ChatResponse> {
    const userEntry: Message = { role: "user", content: userMessage };
    this.messages.push(userEntry);

    const rawResponse = await this.adapter.send(this.messages, this.systemPrompt);
    const parsed = chatResponseSchema.parse(JSON.parse(rawResponse));

    const response: ChatResponse = {
      message: parsed.message,
      newWords: parsed.newWords,
      encouragement: parsed.encouragement,
      correction: parsed.correction ?? undefined,
      hint: parsed.hint
    };

    this.totalMessages += 1;

    if (response.correction) {
      this.totalCorrections += 1;
      this.recentNoCorrectionStreak = 0;
      const key = response.correction.explanation.trim() || "Unspecified mistake";
      this.mistakeCounts.set(key, (this.mistakeCounts.get(key) ?? 0) + 1);
    } else {
      this.recentNoCorrectionStreak += 1;
      if (this.recentNoCorrectionStreak >= 3 && !response.hint) {
        response.hint = this.buildLevelUpHint();
      }
    }

    this.wordTracker.track(response.newWords, this.config.targetLang);
    this.messages.push({ role: "assistant", content: response.message });

    return response;
  }

  getWordSummary(): string {
    return this.wordTracker.getSummary();
  }

  getStats(): LangWireStats {
    const accuracyRate =
      this.totalMessages === 0
        ? 100
        : roundToTwoDecimals(((this.totalMessages - this.totalCorrections) / this.totalMessages) * 100);

    let mostCommonMistake = "No corrections yet";
    let highestCount = 0;
    for (const [mistake, count] of this.mistakeCounts.entries()) {
      if (count > highestCount) {
        highestCount = count;
        mostCommonMistake = mistake;
      }
    }

    return {
      totalMessages: this.totalMessages,
      totalCorrections: this.totalCorrections,
      accuracyRate,
      mostCommonMistake
    };
  }

  setLevel(level: LangWireConfig["level"]): void {
    this.config = { ...this.config, level };
    this.systemPrompt = buildSystemPrompt(this.config);
  }

  exportConversation(): string {
    const payload: ConversationExport = {
      messages: this.messages,
      stats: {
        totalMessages: this.totalMessages,
        totalCorrections: this.totalCorrections,
        mistakeCounts: Object.fromEntries(this.mistakeCounts.entries()),
        recentNoCorrectionStreak: this.recentNoCorrectionStreak
      },
      wordRecords: this.wordTracker.exportRecords().map((record) => ({
        word: record.word,
        lang: record.lang,
        seenCount: record.seenCount,
        lastSeen: record.lastSeen.toISOString()
      }))
    };

    return JSON.stringify(payload);
  }

  importConversation(serialized: string): void {
    const parsed = conversationExportSchema.parse(JSON.parse(serialized));

    this.messages = parsed.messages;
    this.totalMessages = parsed.stats.totalMessages;
    this.totalCorrections = parsed.stats.totalCorrections;
    this.recentNoCorrectionStreak = parsed.stats.recentNoCorrectionStreak;
    this.mistakeCounts.clear();

    for (const [mistake, count] of Object.entries(parsed.stats.mistakeCounts)) {
      this.mistakeCounts.set(mistake, count);
    }

    const records: WordRecord[] = parsed.wordRecords.map((record) => ({
      word: record.word,
      lang: record.lang,
      seenCount: record.seenCount,
      lastSeen: new Date(record.lastSeen)
    }));
    this.wordTracker.importRecords(records);
  }

  resetConversation(): void {
    this.messages = [];
  }

  private buildLevelUpHint(): string {
    const nextLevel = getNextLevel(this.config.level);
    if (!nextLevel) {
      return "Great consistency. Keep practicing at your current level.";
    }

    if (this.config.nativeLang.toLowerCase().startsWith("tr")) {
      return `Son 3 mesajinda hata yok. Hazirsan ${nextLevel} seviyesine gecmeyi deneyebilirsin.`;
    }

    return `You had no corrections in the last 3 messages. Consider trying ${nextLevel} level.`;
  }
}
