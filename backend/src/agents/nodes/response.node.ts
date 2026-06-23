import { GraphNode } from "@langchain/langgraph";
import { AIMessage } from "@langchain/core/messages";
import { createChatModel } from "../model.js";
import { emitPlannerStatus } from "../planner-status.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const responseNode: GraphNode<typeof PlannerState> = async (state, config) => {
  emitPlannerStatus(config, "composeResponse");
  if (state.clarificationNeeded) {
    const questions = state.clarificationQuestions.join("\n- ");
    const finalResponse = `Before I create your roadmap, I need a few details:\n- ${questions}`;
    return {
      finalResponse,
      messages: [new AIMessage(finalResponse)],
    } satisfies Partial<PlannerStateType>;
  }

  const model = createChatModel(0.5);

  const prompt = state.generatedPlan
    ? `Summarize the generated roadmap for the user. Explain the structure, highlight key milestones.

Roadmap JSON:
${JSON.stringify(state.generatedPlan, null, 2)}`
    : `Answer the user's request using the available context. If they asked to continue or update a plan, reference specific next tasks and task IDs when available.

User message: ${state.userMessage}
Intent: ${state.intent}
Plan ID from frontend: ${state.planId || "None"}
Resume: ${state.resumeContext || "None"}
Memory: ${state.memoryContext || "None"}
Projects: ${state.projectContext || "None"}
Plan: ${state.planContext || "None"}
Web: ${state.webContext || "None"}`;

  const response = await model.invoke([
    {
      role: "system",
      content:
        "You are a personal AI Growth Copilot. Be encouraging, specific, and actionable.",
    },
    { role: "user", content: prompt },
  ]);

  const finalResponse =
    typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content);

  return {
    finalResponse,
    messages: [new AIMessage(finalResponse)],
  } satisfies Partial<PlannerStateType>;
};
