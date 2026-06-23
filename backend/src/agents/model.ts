import { ChatOpenAI } from "@langchain/openai";

export function createChatModel(temperature = 0.3) {
  return new ChatOpenAI({
    model: process.env.OPENAI_CHAT_MODEL || "gpt-4.1-mini",
    temperature,
    apiKey: process.env.OPENAI_API_KEY,
  });
}
