"use server";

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
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY in environment");
  }

  if (messages.length === 0) {
    throw new Error("messages must include at least one item");
  }

  const wire = new LangWire({
    targetLang: config.targetLang,
    nativeLang: config.nativeLang,
    level: config.level as LangWireConfig["level"],
    scenario: config.scenario,
    apiKey
  });

  const previousMessages = messages.slice(0, -1);
  for (const message of previousMessages) {
    await wire.chat(message.content);
  }

  const lastMessage = messages[messages.length - 1];
  return wire.chat(lastMessage.content);
}
