export interface ChatRequest {
  message: string;
  conversationId?: string;
  planId?: string;
}

export interface PlanTaskDraft {
  title: string;
  description: string;
  resources: string[];
  estimatedTime: string;
}

export interface PlanDayDraft {
  title: string;
  tasks: PlanTaskDraft[];
}

export interface PlanPhaseDraft {
  title: string;
  objectives: string[];
  days: PlanDayDraft[];
}

export interface PlanDraft {
  title: string;
  goal: string;
  estimatedDuration: string;
  phases: PlanPhaseDraft[];
}

export interface PlanTask extends PlanTaskDraft {
  _id: string;
  completed: boolean;
  completedAt?: string;
}

export interface PlanDay {
  title: string;
  tasks: PlanTask[];
}

export interface PlanPhase {
  title: string;
  objectives: string[];
  days: PlanDay[];
}

export interface Plan {
  _id: string;
  title: string;
  goal: string;
  estimatedDuration: string;
  progress: number;
  status: "draft" | "active" | "completed";
  conversationId?: string;
  phases: PlanPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanSummary {
  _id: string;
  title: string;
  goal: string;
  estimatedDuration: string;
  progress: number;
  status: "draft" | "active" | "completed";
  conversationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  _id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Conversation extends ConversationSummary {
  messages: ConversationMessage[];
}

export interface ChatDonePayload {
  conversationId: string;
  planId?: string;
  clarificationNeeded?: boolean;
  hasPlanDraft?: boolean;
}

export type ChatSSEEvent =
  | { event: "status"; data: { message: string; step?: string } }
  | { event: "clarification"; data: { questions: string[] } }
  | { event: "plan_draft"; data: { plan: PlanDraft; planId: string } }
  | { event: "tool_call"; data: { name: "web_search"; query: string } }
  | { event: "token"; data: { text: string } }
  | { event: "done"; data: ChatDonePayload }
  | { event: "error"; data: { message: string } };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

export interface HistoryItem {
  conversationId: string;
  title: string;
  updatedAt: string;
  planId?: string;
  planStatus?: "draft" | "active" | "completed";
  progress?: number;
}
