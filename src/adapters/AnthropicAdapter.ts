import Anthropic from "@anthropic-ai/sdk";
import type { Message } from "../types";
import { BaseAdapter } from "./BaseAdapter";

export class AnthropicAdapter extends BaseAdapter {
  private readonly client: Anthropic;
  private static readonly primaryModel = "openai/gpt-oss-20b:free";
  private static readonly fallbackModels = [
    "openrouter/free",
    "google/gemini-2.5-flash-lite",
    "qwen/qwen-turbo"
  ];

  constructor(apiKey: string) {
    super();
    this.client = new Anthropic({
      apiKey,
      baseURL: "https://openrouter.ai/api",
      defaultHeaders: {
        "HTTP-Referer": "https://github.com/v1onues/langwire",
        "X-Title": "LangWire"
      }
    });
  }

  async send(messages: Message[], systemPrompt: string): Promise<string> {
    const messagePayload = {
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content
      }))
    };
    const configuredFallback = process.env.OPENROUTER_FALLBACK_MODEL;
    const modelCandidates = [
      AnthropicAdapter.primaryModel,
      ...(configuredFallback ? [configuredFallback] : []),
      ...AnthropicAdapter.fallbackModels
    ];

    let lastError: unknown;
    let response: Awaited<ReturnType<typeof this.client.messages.create>> | null = null;

    for (const model of modelCandidates) {
      try {
        response = await this.client.messages.create({
          model,
          ...messagePayload
        });
        break;
      } catch (error) {
        lastError = error;
        if (!this.isGuardrailOrPolicyError(error)) {
          throw error;
        }
      }
    }

    if (!response) {
      throw lastError instanceof Error
        ? lastError
        : new Error("No compatible OpenRouter endpoint found for current privacy policy");
    }

    const textContent = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return textContent;
  }

  private isGuardrailOrPolicyError(error: unknown): boolean {
    const message = error instanceof Error ? error.message : "";
    return (
      message.includes("No endpoints available matching your guardrail restrictions") ||
      message.includes("Configure: https://openrouter.ai/settings/privacy")
    );
  }
}
