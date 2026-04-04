import type { WordRecord } from "../types";

export class WordTracker {
  private readonly words = new Map<string, WordRecord>();

  private static buildKey(lang: string, word: string): string {
    return `${lang.toLowerCase()}:${word.toLowerCase()}`;
  }

  track(words: string[], lang: string): void {
    for (const rawWord of words) {
      const word = rawWord.trim();
      if (!word) {
        continue;
      }

      const key = WordTracker.buildKey(lang, word);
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

  exportRecords(): WordRecord[] {
    return this.getWords().map((record) => ({ ...record, lastSeen: new Date(record.lastSeen) }));
  }

  importRecords(records: WordRecord[]): void {
    this.words.clear();

    for (const record of records) {
      const word = record.word.trim();
      if (!word) {
        continue;
      }

      const key = WordTracker.buildKey(record.lang, word);
      this.words.set(key, {
        word,
        lang: record.lang,
        seenCount: record.seenCount,
        lastSeen: new Date(record.lastSeen)
      });
    }
  }
}
