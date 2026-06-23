import { GraphNode } from "@langchain/langgraph";
import { searchWeb } from "../../functions/index.js";
import { emitPlannerStatus } from "../planner-status.js";
import { planWebSearchQuery } from "../web-search-query-planner.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const researchNode: GraphNode<typeof PlannerState> = async (state, config) => {
  emitPlannerStatus(config, "webResearch");
  const webSearchQuery = await planWebSearchQuery(state);
  const webContext = await searchWeb(webSearchQuery, 5);

  return {
    webSearchQuery,
    webContext: `Search query: ${webSearchQuery}\n\n${webContext}`,
    webSearchUsed: true,
  } satisfies Partial<PlannerStateType>;
};
