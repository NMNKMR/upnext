import { GraphNode } from "@langchain/langgraph";
import {
  searchProjectsContent,
  searchResumeContent,
} from "../../functions/context-functions.js";
import {
  formatPlanForContext,
  resolvePlanForContext,
} from "../../services/plan.service.js";
import { getPersonalizationMemoryContext } from "../../services/memory.service.js";
import { planRetrievalQueries } from "../context-query-planner.js";
import { emitPlannerStatus } from "../planner-status.js";
import { getContextNeeds } from "../schemas.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const contextNode: GraphNode<typeof PlannerState> = async (state, config) => {
  emitPlannerStatus(config, "gatherContext");
  const needs = getContextNeeds(state.intent);

  const { resumeQuery, projectQuery } = await planRetrievalQueries({
    userMessage: state.userMessage,
    intent: state.intent,
    needs: { resume: needs.resume, projects: needs.projects },
  });

  const [resumeContext, memoryContext, projectContext] = await Promise.all([
    needs.resume ? searchResumeContent(resumeQuery) : Promise.resolve(""),
    needs.memory ? getPersonalizationMemoryContext() : Promise.resolve(""),
    needs.projects ? searchProjectsContent(projectQuery) : Promise.resolve(""),
  ]);

  let planContext = "";
  if (needs.plan) {
    const plan = await resolvePlanForContext({
      planId: state.planId,
      conversationId: state.conversationId,
    });
    if (plan) {
      planContext = formatPlanForContext(plan);
    }
  }

  return {
    resumeContext: resumeContext.slice(0, 4000),
    memoryContext: memoryContext.slice(0, 4000),
    projectContext: projectContext.slice(0, 4000),
    planContext,
  } satisfies Partial<PlannerStateType>;
};
