import Anthropic from "@anthropic-ai/sdk";
import type { Message } from "../types";
import { BaseAdapter } from "./BaseAdapter";

export class AnthropicAdapter extends BaseAdapter {
  private readonly client: Anthropic;
  private static readonly primaryModel = "openai/gpt-oss-20b:free";
  private static readonly fallbackModel = "openrouter/free";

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

    let response: Awaited<ReturnType<typeof this.client.messages.create>>;

    try {
      response = await this.client.messages.create({
        model: AnthropicAdapter.primaryModel,
        ...messagePayload
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const shouldFallback =
        message.includes("No endpoints available matching your guardrail restrictions") ||
        message.includes("Configure: https://openrouter.ai/settings/privacy");

      if (!shouldFallback) {
        throw error;
      }

      response = await this.client.messages.create({
        model: AnthropicAdapter.fallbackModel,
        ...messagePayload
      });
    }

    const textContent = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return textContent;
  }
}
