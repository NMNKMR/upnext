import { z } from "zod";
import { createChatModel } from "../agents/model.js";
import type { MemoryType } from "../models/memory-profile.model.js";
import { addMemories } from "./memory.service.js";

const memoryTypeSchema = z.enum(["preference", "skill", "goal", "general"]);

const extractionSchema = z.object({
  memories: z.array(
    z.object({
      memory: z.string(),
      type: memoryTypeSchema,
    }),
  ),
});

export async function extractAndSaveMemories(input: {
  userMessage: string;
  assistantResponse: string;
  existingMemoryContext: string;
}): Promise<number> {
  const model = createChatModel(0).withStructuredOutput(extractionSchema);

  const result = await model.invoke([
    {
      role: "system",
      content: `Extract durable facts about the user from this exchange.
Only include clear preferences, skills, long-term goals, or general facts worth remembering later.
Return an empty memories array if nothing new should be stored.
Do not duplicate facts that already exist in the user's stored memories.
Always set type to one of: preference, skill, goal, general.

Important:
- Do NOT store the subject of a single roadmap or plan request as a goal (e.g. "learning Docker", "SQL plan", "DevOps roadmap")
- Store goals only for explicit long-term aspirations the user states (e.g. "I want to become a backend engineer")
- Store planning constraints as preferences (e.g. "10 hours per week", "prefers project-based learning")`,
    },
    {
      role: "user",
      content: `Existing memories:
${input.existingMemoryContext || "No memories stored yet."}

Latest exchange:
User: ${input.userMessage}
Assistant: ${input.assistantResponse}`,
    },
  ]);

  return addMemories(
    result.memories.map((item) => ({
      text: item.memory,
      type: item.type as MemoryType,
    })),
  );
}
