import type { WordRecord } from "../types";

export class WordTracker {
  private readonly words = new Map<string, WordRecord>();

  track(words: string[], lang: string): void {
    for (const rawWord of words) {
      const word = rawWord.trim();
      if (!word) {
        continue;
      }

      const key = `${lang.toLowerCase()}:${word.toLowerCase()}`;
      const existing = this.words.get(key);

      if (existing) {
        existing.seenCount += 1;
        existing.lastSeen = new Date();
        continue;
      }

      this.words.set(key, {
        word,
        lang,
        seenCount: 1,
        lastSeen: new Date()
      });
    }
  }

  getWords(): WordRecord[] {
    return [...this.words.values()].sort((a, b) => b.seenCount - a.seenCount);
  }

  getSummary(): string {
    const allWords = this.getWords();
    const total = allWords.length;

    if (total === 0) {
      return "0 words learned.";
    }

    const topWords = allWords
      .slice(0, 3)
      .map((record) => record.word)
      .join(", ");

    return `${total} words learned, top words: ${topWords}`;
  }
}
