import { z } from "zod";
import { createChatModel } from "./model.js";
import {
  formatRecentConversation,
  getOriginalUserRequest,
  isClarificationFollowUp,
} from "./intent-rules.js";
import type { Intent } from "./schemas.js";
import type { PlannerStateType } from "./state.js";

export const webSearchQuerySchema = z.object({
  searchQuery: z
    .string()
    .describe(
      "Concise web search query for tutorials, roadmaps, documentation, and best practices",
    ),
  primaryGoal: z
    .string()
    .describe("The main learning or project goal across the conversation"),
});

function buildFallbackWebQuery(state: PlannerStateType): string {
  const goalText = getOriginalUserRequest(state);
  return `${goalText} tutorial roadmap best practices latest resources`;
}

export async function planWebSearchQuery(
  state: PlannerStateType,
): Promise<string> {
  const fallback = buildFallbackWebQuery(state);
  const originalRequest = getOriginalUserRequest(state);
  const clarificationFollowUp = isClarificationFollowUp(state);

  try {
    const model = createChatModel(0).withStructuredOutput(webSearchQuerySchema);

    const result = await model.invoke([
      {
        role: "system",
        content: `Write a web search query for Tavily to find high-quality learning resources.

Critical rules:
- Anchor the query on the ORIGINAL user request, not the latest message
- Never turn clarification answers into the search topic (bad: "10 hours per week project based")
- Good: "Docker beginner roadmap tutorial hands-on projects 2025"
- Include the actual topic from the original request plus terms like tutorial, roadmap, best practices, documentation
- Fold clarification answers into the query only as modifiers (e.g. beginner, project-based, part-time)
- Keep the query under 20 words, keyword-rich, suitable for web search`,
      },
      {
        role: "user",
        content: `Intent: ${state.intent || "learn_topic"}
Original request (PRIMARY topic): ${originalRequest}
Latest message${clarificationFollowUp ? " (clarification answers — constraints only)" : ""}: ${state.userMessage}

Resume context:
${state.resumeContext.slice(0, 800) || "None"}

Memory context:
${state.memoryContext.slice(0, 400) || "None"}

Full recent conversation:
${formatRecentConversation(state)}`,
      },
    ]);

    const query = result.searchQuery.trim();
    if (!query || query.length < 8) {
      return fallback;
    }

    return query;
  } catch {
    return fallback;
  }
}

export function summarizeWebSearchInput(state: PlannerStateType): {
  intent?: Intent;
  originalRequest: string;
  latestMessage: string;
  clarificationFollowUp: boolean;
  fallbackQuery: string;
} {
  return {
    intent: state.intent,
    originalRequest: getOriginalUserRequest(state),
    latestMessage: state.userMessage,
    clarificationFollowUp: isClarificationFollowUp(state),
    fallbackQuery: buildFallbackWebQuery(state),
  };
}
