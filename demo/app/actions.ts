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
}
