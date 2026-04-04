import { z } from "zod";
import { AnthropicAdapter } from "../adapters/AnthropicAdapter";
import { buildSystemPrompt } from "../prompts/system";
import type { ChatResponse, LangWireConfig, Message } from "../types";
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
  encouragement: z.string().optional()
});

export class LangWire {
  private readonly adapter: AnthropicAdapter;
  private readonly wordTracker: WordTracker;
  private readonly systemPrompt: string;
  private readonly config: LangWireConfig;
  private messages: Message[] = [];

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
      correction: parsed.correction ?? undefined
    };

    this.wordTracker.track(response.newWords, this.config.targetLang);
    this.messages.push({ role: "assistant", content: response.message });

    return response;
  }

  getWordSummary(): string {
    return this.wordTracker.getSummary();
  }

  resetConversation(): void {
    this.messages = [];
  }
}
