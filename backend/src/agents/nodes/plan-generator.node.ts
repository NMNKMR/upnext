import { GraphNode } from "@langchain/langgraph";
import { createChatModel } from "../model.js";
import {
  formatRecentConversation,
  getOriginalUserRequest,
  isClarificationFollowUp,
} from "../intent-rules.js";
import { emitPlannerStatus } from "../planner-status.js";
import { isReviseIntent, planDraftSchema } from "../schemas.js";
import { upsertDraftPlan } from "../../services/plan.service.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const planGeneratorNode: GraphNode<typeof PlannerState> = async (
  state,
  config,
) => {
  emitPlannerStatus(config, "generatePlan");
  const model = createChatModel(0.4).withStructuredOutput(planDraftSchema);

  const revisionHint = isReviseIntent(state.intent)
    ? `\nRevise the existing plan below based on the user's requested changes. Keep what still fits and update the rest.\n\nExisting plan:\n${state.planContext || "None"}`
    : "";

  const originalRequest = getOriginalUserRequest(state);
  const clarificationFollowUp = isClarificationFollowUp(state);

  const generatedPlan = await model.invoke([
    {
      role: "system",
      content: `Create a structured learning/project roadmap.
Requirements:
- Anchor the roadmap ONLY on the user's current request and conversation
- Do NOT merge unrelated past topics; memory holds preferences and skills, not the topic of this plan
- Use memory only for personalization: weekly hours, learning style, experience level, constraints
- Use resume and project context for skills and background relevant to the current request
- Break into phases (weeks), days, and tasks
- Include objectives, estimated time, resources, and milestones
- Be practical and actionable
- For task description, resources, or estimatedTime with no value, use an empty string or empty array`,
    },
    {
      role: "user",
      content: `Original request (PRIMARY topic): ${originalRequest}
Latest message${clarificationFollowUp ? " (clarification answers — constraints only)" : ""}: ${state.userMessage}
Intent: ${state.intent}${revisionHint}

Recent conversation:
${formatRecentConversation(state)}

Resume context:
${state.resumeContext || "None"}

Memory context (preferences and skills only — not past plan topics):
${state.memoryContext || "None"}

Project context:
${state.projectContext || "None"}

Web research:
${state.webContext || "None"}`,
    },
  ]);

  let savedPlanId: string | undefined;
  if (state.conversationId) {
    const saved = await upsertDraftPlan({
      plan: generatedPlan,
      conversationId: state.conversationId,
      planId: state.planId,
    });
    savedPlanId = saved._id.toString();
  }

  return {
    generatedPlan,
    savedPlanId,
  } satisfies Partial<PlannerStateType>;
};
