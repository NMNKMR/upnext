import { apiFetch } from "./client";
import type { Conversation, ConversationSummary } from "@/lib/types/api";

export function listConversations(): Promise<ConversationSummary[]> {
  return apiFetch<ConversationSummary[]>("/api/v1/conversations");
}

export function getConversation(id: string): Promise<Conversation> {
  return apiFetch<Conversation>(`/api/v1/conversations/${id}`);
}

export interface DeleteConversationResponse {
  message: string;
  conversationId: string;
  plansDeleted: number;
}

export function deleteConversation(id: string): Promise<DeleteConversationResponse> {
  return apiFetch<DeleteConversationResponse>(`/api/v1/conversations/${id}`, {
    method: "DELETE",
  });
}
