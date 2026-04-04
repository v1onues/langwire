import Anthropic from "@anthropic-ai/sdk";
import type { Message } from "../types";
import { BaseAdapter } from "./BaseAdapter";

export class AnthropicAdapter extends BaseAdapter {
  private readonly client: Anthropic;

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
    const response = await this.client.messages.create({
      model: "openai/gpt-oss-20b:free",
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content
      }))
    });

    const textContent = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return textContent;
  }
}
