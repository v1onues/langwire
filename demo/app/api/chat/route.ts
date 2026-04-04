import { LangWire, type ChatResponse, type LangWireConfig } from "langwire";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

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

type RequestBody = {
  messages: InputMessage[];
  config: InputConfig;
};

function fallbackResponse(message: string, encouragement?: string): ChatResponse {
  return {
    message,
    newWords: [],
    encouragement
  };
}

export async function POST(request: Request): Promise<NextResponse<ChatResponse>> {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        fallbackResponse(
          "Sunucu ayari eksik: ANTHROPIC_API_KEY tanimli degil. Vercel proje ayarlarina ekleyip yeniden deploy edin.",
          "Konfigurasyon duzeltildiginde tekrar deneyelim."
        )
      );
    }

    const body = (await request.json()) as RequestBody;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const config = body.config;

    if (!config || messages.length === 0) {
      return NextResponse.json(fallbackResponse("Mesaj alinamadi. Lutfen tekrar yazip gonder."));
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
      return NextResponse.json(await wire.chat(lastMessage.content));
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

    return NextResponse.json(await wire.chat(contextualMessage));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";

    if (
      message.includes("No endpoints available matching your guardrail restrictions") ||
      message.includes("Configure: https://openrouter.ai/settings/privacy")
    ) {
      return NextResponse.json(
        fallbackResponse(
          "OpenRouter gizlilik/policy ayari bu modeli engelliyor. openrouter.ai/settings/privacy uzerinden ayari guncelle veya OPENROUTER_FALLBACK_MODEL ile izinli bir model tanimla.",
          "Ayar guncellendikten sonra tekrar deneyelim."
        ),
        { status: 200 }
      );
    }

    return NextResponse.json(
      fallbackResponse(`Gecici bir sunucu hatasi olustu: ${message}`, "Birkac saniye sonra tekrar deneyin."),
      { status: 200 }
    );
  }
}
