export type Intent =
  | "learn_topic"
  | "build_project"
  | "career_guidance"
  | "revise_plan"
  | "continue_plan"
  | "update_progress"
  | "general";

export type { PlanDraft } from "../agents/schemas.js";

export type PlanStatus = "draft" | "active" | "completed";

export interface ChatRequest {
  message: string;
  conversationId?: string;
  planId?: string;
}

export interface ChatDonePayload {
  conversationId: string;
  planId?: string;
  clarificationNeeded?: boolean;
  hasPlanDraft?: boolean;
}
