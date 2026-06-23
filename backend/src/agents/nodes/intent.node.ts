import { GraphNode } from "@langchain/langgraph";
import { createChatModel } from "../model.js";
import { emitPlannerStatus } from "../planner-status.js";
import {
  applyIntentRules,
  formatRecentConversation,
  isClarificationFollowUp,
} from "../intent-rules.js";
import { intentClassificationSchema } from "../schemas.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const intentNode: GraphNode<typeof PlannerState> = async (state, config) => {
  emitPlannerStatus(config, "classifyIntent");
  const model = createChatModel(0).withStructuredOutput(
    intentClassificationSchema,
  );

  const planHint = state.planId
    ? `planId=${state.planId} is provided. Use revise_plan only when the user asks to edit that plan. Use continue_plan or update_progress when they refer to ongoing tasks or progress.`
    : `No planId provided. Do NOT use revise_plan, continue_plan, or update_progress.`;

  const clarificationHint = isClarificationFollowUp(state)
    ? `The user is answering clarification questions from the previous assistant turn. Classify this as learn_topic, build_project, or career_guidance based on the original goal in the conversation — NOT general.`
    : "";

  const result = await model.invoke([
    {
      role: "system",
      content: `Classify the user's latest message for a personal AI growth copilot.

Rules:
- learn_topic: user wants to learn a skill or technology
- build_project: user wants to build a project
- career_guidance: user wants career or job guidance
- revise_plan: ONLY when planId is provided AND user asks to change an existing roadmap
- continue_plan: ONLY when planId is provided AND user wants next steps
- update_progress: ONLY when planId is provided AND user reports task progress
- general: casual chat or unrelated questions only

When the user is answering clarification follow-up questions, pick the planning intent that matches the original request.`,
    },
    {
      role: "user",
      content: `Latest message: ${state.userMessage}
${planHint}
${clarificationHint}

Recent conversation:
${formatRecentConversation(state)}`,
    },
  ]);

  return {
    intent: applyIntentRules(result.intent, state),
  } satisfies Partial<PlannerStateType>;
};
