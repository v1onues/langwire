import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../adapters/AnthropicAdapter", () => {
  class AnthropicAdapter {
    static responseQueue: string[] = [];

    constructor(_apiKey: string) {}

    async send(): Promise<string> {
      const next = AnthropicAdapter.responseQueue.shift();
      if (!next) {
        throw new Error("No mocked response available");
      }
      return next;
    }
  }

  return { AnthropicAdapter };
});

import { AnthropicAdapter } from "../adapters/AnthropicAdapter";
import { LangWire } from "./LangWire";

type MockedAdapterClass = typeof AnthropicAdapter & {
  responseQueue: string[];
};

function queueResponses(payloads: Array<Record<string, unknown>>): void {
  const mocked = AnthropicAdapter as MockedAdapterClass;
  mocked.responseQueue = payloads.map((payload) => JSON.stringify(payload));
}

function createWire(): LangWire {
  return new LangWire({
    targetLang: "en",
    nativeLang: "tr",
    level: "A1",
    apiKey: "test-key"
  });
}

describe("LangWire", () => {
  beforeEach(() => {
    const mocked = AnthropicAdapter as MockedAdapterClass;
    mocked.responseQueue = [];
  });

  it("returns optional hint field from response", async () => {
    queueResponses([
      {
        message: "Try this sentence.",
        correction: null,
        newWords: ["try"],
        hint: "Kisa bir ipucu: once ozneyi kur."
      }
    ]);

    const wire = createWire();
    const response = await wire.chat("yardim");

    expect(response.hint).toBe("Kisa bir ipucu: once ozneyi kur.");
  });

  it("accepts null hint without failing", async () => {
    queueResponses([
      {
        message: "Great job, no correction needed.",
        correction: null,
        newWords: [],
        hint: null
      }
    ]);

    const wire = createWire();
    const response = await wire.chat("test");

    expect(response.message).toBe("Great job, no correction needed.");
    expect(response.hint).toBeUndefined();
  });

  it("falls back to plain text when model returns malformed JSON", async () => {
    const mocked = AnthropicAdapter as MockedAdapterClass;
    mocked.responseQueue = ['{"message":"Great job, no correction needed.","newWords":["word"]'];

    const wire = createWire();
    const response = await wire.chat("test");

    expect(response.message).toContain("Great job, no correction needed");
    expect(response.newWords).toEqual([]);
  });

  it("returns stats with corrections and most common mistake", async () => {
    queueResponses([
      {
        message: "Response 1",
        correction: {
          original: "I goed",
          fixed: "I went",
          explanation: "Use past tense form of go"
        },
        newWords: ["went"]
      },
      {
        message: "Response 2",
        correction: null,
        newWords: ["today"]
      },
      {
        message: "Response 3",
        correction: {
          original: "He go",
          fixed: "He goes",
          explanation: "Use present simple third person s"
        },
        newWords: ["goes"]
      }
    ]);

    const wire = createWire();
    await wire.chat("msg1");
    await wire.chat("msg2");
    await wire.chat("msg3");

    expect(wire.getStats()).toEqual({
      totalMessages: 3,
      totalCorrections: 2,
      accuracyRate: 33.33,
      mostCommonMistake: "Use past tense form of go"
    });
  });

  it("suggests level up in hint after three no-correction replies", async () => {
    queueResponses([
      { message: "A", correction: null, newWords: [] },
      { message: "B", correction: null, newWords: [] },
      { message: "C", correction: null, newWords: [] }
    ]);

    const wire = createWire();
    wire.setLevel("B1");

    await wire.chat("m1");
    await wire.chat("m2");
    const response = await wire.chat("m3");

    expect(response.hint).toContain("B2");
  });

  it("exports and imports conversation history as JSON", async () => {
    queueResponses([
      {
        message: "First",
        correction: {
          original: "She walk",
          fixed: "She walks",
          explanation: "Add s for third person"
        },
        newWords: ["walks"]
      },
      {
        message: "Second",
        correction: null,
        newWords: ["great"]
      }
    ]);

    const wire = createWire();
    await wire.chat("u1");
    await wire.chat("u2");

    const exported = wire.exportConversation();
    const parsed = JSON.parse(exported) as { messages: unknown[] };
    expect(parsed.messages.length).toBe(4);

    queueResponses([{ message: "Third", correction: null, newWords: [] }]);

    const importedWire = createWire();
    importedWire.importConversation(exported);

    expect(importedWire.getStats()).toEqual(wire.getStats());
    expect(importedWire.getWordSummary()).toContain("2 words learned");

    await importedWire.chat("u3");
    expect(importedWire.getStats().totalMessages).toBe(3);
  });
});
