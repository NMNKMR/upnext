import { getWriter, type LangGraphRunnableConfig } from "@langchain/langgraph";

export const PLANNER_STATUS = {
  classifyIntent: "Understanding your request...",
  gatherContext: "Collecting your context...",
  checkClarification: "Checking if more details are needed...",
  webResearch: "Searching the web...",
  generatePlan: "Generating your plan...",
  composeResponse: "Composing response...",
} as const;

export type PlannerStatusStep = keyof typeof PLANNER_STATUS;

export function emitPlannerStatus(
  config: LangGraphRunnableConfig | undefined,
  step: PlannerStatusStep,
) {
  getWriter(config)?.({
    step,
    message: PLANNER_STATUS[step],
  });
}
