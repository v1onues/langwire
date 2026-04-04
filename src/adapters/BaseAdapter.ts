import type { Message } from "../types";

export abstract class BaseAdapter {
  abstract send(messages: Message[], systemPrompt: string): Promise<string>;
}
