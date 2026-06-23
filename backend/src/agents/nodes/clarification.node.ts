import { GraphNode } from "@langchain/langgraph";
import { z } from "zod";
import {
  formatRecentConversation,
  getPreviouslyAskedQuestions,
  isClarificationFollowUp,
} from "../intent-rules.js";
import { createChatModel } from "../model.js";
import { emitPlannerStatus } from "../planner-status.js";
import { isInitialPlanningIntent } from "../schemas.js";
import { PlannerState, type PlannerStateType } from "../state.js";

const clarificationSchema = z.object({
  clarificationNeeded: z.boolean(),
  clarificationQuestions: z.array(z.string()).default([]),
});

export const clarificationNode: GraphNode<typeof PlannerState> = async (
  state,
  config,
) => {
  emitPlannerStatus(config, "checkClarification");
  if (!isInitialPlanningIntent(state.intent)) {
    return {
      clarificationNeeded: false,
      clarificationQuestions: [],
    } satisfies Partial<PlannerStateType>;
  }

  if (isClarificationFollowUp(state)) {
    return {
      clarificationNeeded: false,
      clarificationQuestions: [],
    } satisfies Partial<PlannerStateType>;
  }

  const previouslyAsked = getPreviouslyAskedQuestions(state);
  const model = createChatModel(0.2).withStructuredOutput(clarificationSchema);

  const result = await model.invoke([
    {
      role: "system",
      content: `Decide if clarification is still needed before creating a learning or project roadmap.

Rules:
- Ask at most ONE round of 1-3 questions total across the conversation
- Never repeat a question already asked
- Do NOT ask about skills, languages, or experience already present in the resume or project context
- If the user says they don't know something, accept that and do not ask follow-ups about the same topic
- Only ask about missing planning inputs: weekly hours, deadline, project type, experience level, or goal scope
- If enough context exists to build a reasonable roadmap, set clarificationNeeded to false`,
    },
    {
      role: "user",
      content: `Intent: ${state.intent}
User message: ${state.userMessage}

Resume context:
${state.resumeContext || "None"}

Memory context:
${state.memoryContext || "None"}

Project context:
${state.projectContext || "None"}

Previously asked clarification questions:
${previouslyAsked.length > 0 ? previouslyAsked.map((q) => `- ${q}`).join("\n") : "None"}

Recent conversation:
${formatRecentConversation(state)}`,
    },
  ]);

  const newQuestions = (result.clarificationQuestions ?? []).filter(
    (question) =>
      !previouslyAsked.some(
        (asked) => asked.toLowerCase() === question.toLowerCase(),
      ),
  );

  const clarificationNeeded =
    result.clarificationNeeded && newQuestions.length > 0;

  return {
    clarificationNeeded,
    clarificationQuestions: clarificationNeeded ? newQuestions : [],
  } satisfies Partial<PlannerStateType>;
};
