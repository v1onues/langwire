export const maxDuration = 60;

import { LangWire, type ChatResponse, type LangWireConfig } from "langwire";

type InputMessage = {
  role: string;
  content: string;
};

type InputConfig = {
  targetLang: string;
  nativeLang: string;
  level: string;
  scenario: string;
};

export async function sendMessage(
  messages: InputMessage[],
  config: InputConfig
): Promise<ChatResponse> {
  "use server";

  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return {
        message:
          "Sunucu ayari eksik: ANTHROPIC_API_KEY tanimli degil. Vercel proje ayarlarina ekleyip yeniden deploy edin.",
        newWords: [],
        encouragement: "Konfigurasyon duzeltildiginde tekrar deneyelim."
      };
    }

    if (messages.length === 0) {
      return {
        message: "Mesaj alinamadi. Lutfen tekrar yazip gonder.",
        newWords: []
      };
    }

    const normalizedMessages = messages.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.content
    })) as Array<{ role: "user" | "assistant"; content: string }>;

    const wire = new LangWire({
      targetLang: config.targetLang,
      nativeLang: config.nativeLang,
      level: config.level as LangWireConfig["level"],
      scenario: config.scenario,
      apiKey
    });

    const lastMessage = normalizedMessages[normalizedMessages.length - 1];
    const previousMessages = normalizedMessages.slice(0, -1);

    if (previousMessages.length === 0) {
      return wire.chat(lastMessage.content);
    }

    const serializedHistory = previousMessages
      .slice(-8)
      .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
      .join("\n");

    const contextualMessage = [
      "Conversation context:",
      serializedHistory,
      "",
      `Latest user message: ${lastMessage.content}`
    ].join("\n");

    return wire.chat(contextualMessage);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";

    return {
      message: `Gecici bir sunucu hatasi olustu: ${message}`,
      newWords: [],
      encouragement: "Birkac saniye sonra tekrar deneyin."
    };
  }
}
