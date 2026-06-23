import type {
  ConversationSummary,
  HistoryItem,
  PlanSummary,
} from "@/lib/types/api";

export function mergeHistory(
  conversations: ConversationSummary[],
  plans: PlanSummary[],
): HistoryItem[] {
  const planByConversation = new Map<string, PlanSummary>();

  for (const plan of plans) {
    const convId = plan.conversationId
      ? String(plan.conversationId)
      : undefined;
    if (convId) {
      const existing = planByConversation.get(convId);
      if (!existing || new Date(plan.updatedAt) > new Date(existing.updatedAt)) {
        planByConversation.set(convId, plan);
      }
    }
  }

  return conversations
    .map((conversation) => {
      const plan = planByConversation.get(conversation._id);
      return {
        conversationId: conversation._id,
        title: plan?.title ?? conversation.title,
        updatedAt: plan?.updatedAt ?? conversation.updatedAt,
        planId: plan?._id,
        planStatus: plan?.status,
        progress: plan?.progress,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
}
