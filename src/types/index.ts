export interface LangWireConfig {
  targetLang: string;
  nativeLang: string;
  level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  scenario?: string;
  apiKey: string;
}

export interface ChatResponse {
  message: string;
  correction?: Correction;
  newWords: string[];
  encouragement?: string;
  hint?: string;
}

export interface Correction {
  original: string;
  fixed: string;
  explanation: string;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface WordRecord {
  word: string;
  lang: string;
  seenCount: number;
  lastSeen: Date;
}

export interface LangWireStats {
  totalMessages: number;
  totalCorrections: number;
  accuracyRate: number;
  mostCommonMistake: string;
}

export interface ConversationExport {
  messages: Message[];
  stats: {
    totalMessages: number;
    totalCorrections: number;
    mistakeCounts: Record<string, number>;
    recentNoCorrectionStreak: number;
  };
  wordRecords: Array<{
    word: string;
    lang: string;
    seenCount: number;
    lastSeen: string;
  }>;
}
