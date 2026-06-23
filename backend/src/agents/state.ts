import { MessagesValue, StateSchema } from "@langchain/langgraph";
import { z } from "zod";
import { intentSchema, planDraftSchema } from "./schemas.js";

export const PlannerState = new StateSchema({
  messages: MessagesValue,
  userMessage: z.string().default(""),
  conversationId: z.string().optional(),
  planId: z.string().optional(),
  intent: intentSchema.optional(),
  clarificationNeeded: z.boolean().default(false),
  clarificationQuestions: z.array(z.string()).default(() => []),
  resumeContext: z.string().default(""),
  memoryContext: z.string().default(""),
  projectContext: z.string().default(""),
  planContext: z.string().default(""),
  webContext: z.string().default(""),
  webSearchQuery: z.string().default(""),
  webSearchUsed: z.boolean().default(false),
  generatedPlan: planDraftSchema.optional(),
  savedPlanId: z.string().optional(),
  finalResponse: z.string().default(""),
});

export type PlannerStateType = typeof PlannerState.State;
export type PlannerStateUpdate = typeof PlannerState.Update;
