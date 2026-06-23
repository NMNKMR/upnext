import { streamChat } from "@/lib/api/chat";
import { getPlan } from "@/lib/api/plans";
import { useInvalidateHistory } from "@/lib/hooks/use-history";
import {
  getConversationId,
  setActivePlanId,
  setConversationId,
  setPlanId,
} from "@/lib/storage/session";
import { normalizePlanDraft } from "@/lib/utils/plan";
import { useChatStore } from "@/stores/chat-store";
import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";

async function resolveConversationId(
  explicitId?: string,
): Promise<string | undefined> {
  if (explicitId) return explicitId;

  const storeId = useChatStore.getState().conversationId;
  if (storeId) return storeId;

  const persistedId = await getConversationId();
  if (persistedId) {
    useChatStore.getState().setConversationId(persistedId);
    return persistedId;
  }

  return undefined;
}

export function useChat() {
  const invalidateHistory = useInvalidateHistory();
  const state = useChatStore(
    useShallow((s) => ({
      conversationId: s.conversationId,
      planId: s.planId,
      plan: s.plan,
      planDraft: s.planDraft,
      planStatus: s.planStatus,
      messages: s.messages,
      clarificationQuestions: s.clarificationQuestions,
      isStreaming: s.isStreaming,
      streamingContent: s.streamingContent,
      statusMessage: s.statusMessage,
      statusStep: s.statusStep,
      completedStatusSteps: s.completedStatusSteps,
      error: s.error,
      viewMode: s.viewMode,
      firstUserMessage: s.firstUserMessage,
      reset: s.reset,
      setError: s.setError,
      setViewMode: s.setViewMode,
      setPlan: s.setPlan,
    })),
  );

  const sendMessage = useCallback(
    async (message: string, options?: { conversationId?: string; planId?: string }) => {
      const store = useChatStore.getState();
      const trimmed = message.trim();
      if (!trimmed || store.isStreaming) return null;

      const conversationId = await resolveConversationId(options?.conversationId);
      const planId = options?.planId ?? store.planId ?? undefined;

      store.setError(null);
      store.addUserMessage(trimmed);
      store.startAssistantMessage();

      let newConversationId: string | null = conversationId ?? null;
      let returnedPlanId: string | null = planId ?? null;

      try {
        await streamChat(
          {
            message: trimmed,
            conversationId,
            planId,
          },
          (event) => {
            const current = useChatStore.getState();
            switch (event.event) {
              case "status":
                current.setStatusMessage(event.data.message, event.data.step);
                break;
              case "clarification":
                current.setClarificationQuestions(event.data.questions);
                break;
              case "plan_draft":
                current.setPlanDraft(normalizePlanDraft(event.data.plan));
                current.setPlanId(event.data.planId);
                current.setPlanStatus("draft");
                returnedPlanId = event.data.planId;
                break;
              case "token":
                current.appendStreamingToken(event.data.text);
                break;
              case "done": {
                newConversationId = event.data.conversationId;
                current.setConversationId(event.data.conversationId);
                void setConversationId(event.data.conversationId);
                if (event.data.planId) {
                  current.setPlanId(event.data.planId);
                  returnedPlanId = event.data.planId;
                  void setPlanId(event.data.planId);
                }
                break;
              }
              case "error":
                current.setError(event.data.message);
                break;
            }
          },
        );

        const afterStream = useChatStore.getState();
        if (afterStream.clarificationQuestions?.length) {
          afterStream.finalizeClarificationMessage();
        } else {
          afterStream.finalizeAssistantMessage();
        }
        afterStream.setIsStreaming(false);
        afterStream.setStatusMessage(null);
        useChatStore.setState({ statusStep: null, completedStatusSteps: [] });

        if (returnedPlanId && afterStream.planStatus !== "active") {
          try {
            const plan = await getPlan(returnedPlanId);
            if (plan.status === "draft") {
              afterStream.setPlanDraft(normalizePlanDraft(plan));
              afterStream.setPlanStatus("draft");
            }
          } catch {
            // Plan fetch is best-effort after draft generation.
          }
        }

        invalidateHistory();
        return newConversationId;
      } catch (err) {
        const onError = useChatStore.getState();
        onError.setIsStreaming(false);
        onError.setStatusMessage(null);
        useChatStore.setState({ statusStep: null, completedStatusSteps: [] });
        if (onError.clarificationQuestions?.length) {
          onError.finalizeClarificationMessage();
        } else {
          onError.finalizeAssistantMessage();
        }
        onError.setError(err instanceof Error ? err.message : "Chat failed");
        return null;
      }
    },
    [invalidateHistory],
  );

  const hydrateFromConversation = useCallback(async (conversationId: string) => {
    const store = useChatStore.getState();
    const { getConversation } = await import("@/lib/api/conversations");
    const conversation = await getConversation(conversationId);
    const messages = conversation.messages.map((message, index) => ({
      id: `loaded-${index}`,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt,
    }));

    const firstUser = conversation.messages.find((m) => m.role === "user");
    store.setConversationId(conversationId);
    void setConversationId(conversationId);
    store.setMessages(messages);
    if (firstUser) store.setFirstUserMessage(firstUser.content);

    const { listPlans } = await import("@/lib/api/plans");
    const plans = await listPlans();
    const linked = plans
      .filter((p) => p.conversationId && String(p.conversationId) === conversationId)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )[0];

    if (linked) {
      store.setPlanId(linked._id);
      store.setPlanStatus(linked.status);
      if (linked.status === "active" || linked.status === "completed") {
        const plan = await getPlan(linked._id);
        store.setPlan(normalizePlanDraft(plan) as typeof plan);
        store.setViewMode("plan");
        if (linked.status === "active") {
          await setActivePlanId(linked._id);
        }
      } else {
        const plan = await getPlan(linked._id);
        store.setPlanDraft(normalizePlanDraft(plan));
        store.setViewMode("chat");
      }
    }
  }, []);

  const activateCurrentPlan = useCallback(async (overridePlanId?: string) => {
    const store = useChatStore.getState();
    const planId = overridePlanId ?? store.planId;
    if (!planId) return;

    const { activatePlan } = await import("@/lib/api/plans");
    const plan = await activatePlan(planId);
    store.setPlan(normalizePlanDraft(plan) as typeof plan);
    store.setPlanId(plan._id);
    store.setPlanStatus("active");
    store.setPlanDraft(null);
    store.setViewMode("plan");
    await setActivePlanId(plan._id);
    await setPlanId(plan._id);
    invalidateHistory();
  }, [invalidateHistory]);

  return {
    ...state,
    sendMessage,
    hydrateFromConversation,
    activateCurrentPlan,
  };
}
