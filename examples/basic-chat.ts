import "dotenv/config";
import { LangWire } from "../src";

async function main(): Promise<void> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY in .env");
  }

  const langWire = new LangWire({
    targetLang: "en",
    nativeLang: "tr",
    level: "A1",
    apiKey
  });

  const inputs = [
    "Merhaba! Benim adim Veli.",
    "I am like coffee and book.",
    "Can you help me introduce myself in English?"
  ];

  for (const input of inputs) {
    const response = await langWire.chat(input);

    console.log(`User: ${input}`);
    console.log(`Assistant: ${response.message}`);

    if (response.correction) {
      console.log("Correction:");
      console.log(`- Original: ${response.correction.original}`);
      console.log(`- Fixed: ${response.correction.fixed}`);
      console.log(`- Explanation: ${response.correction.explanation}`);
    }

    console.log("---");
  }

  console.log(`Word summary: ${langWire.getWordSummary()}`);
}

main().catch((error: unknown) => {
  console.error("Example failed:", error);
  process.exitCode = 1;
});
