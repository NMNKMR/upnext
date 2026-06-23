import ChatBox from "@/components/chat-box";
import ChatOptionsMenu from "@/components/chat-options-menu";
import ClarificationForm from "@/components/clarification-form";
import ErrorBanner from "@/components/error-banner";
import HistoryDrawer from "@/components/history-drawer";
import KeyboardScreen from "@/components/keyboard-screen";
import MessageList from "@/components/message-list";
import PlanDraftSheet from "@/components/plan-draft-sheet";
import PlanView from "@/components/plan-view";
import ScreenHeader from "@/components/screen-header";
import ToastBanner from "@/components/toast-banner";
import { useTheme } from "@/context/theme";
import { deleteConversation } from "@/lib/api/conversations";
import { uploadResume } from "@/lib/api/upload";
import { NEW_CHAT_ROUTE_ID } from "@/lib/constants/routes";
import { useChat } from "@/lib/hooks/use-chat";
import { useHistory, useInvalidateHistory } from "@/lib/hooks/use-history";
import { fonts } from "@/lib/fonts";
import { clipTitle } from "@/lib/utils/format";
import type { Plan } from "@/lib/types/api";
import { clearSession } from "@/lib/storage/session";
import { useChatStore } from "@/stores/chat-store";
import { useMutation } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function ChatScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const routeId = Array.isArray(rawId) ? rawId[0] : rawId;
  const { colors } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [hydrateError, setHydrateError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const autoOpenedPlanIdRef = useRef<string | null>(null);

  const { items, loading: historyLoading, refresh: refreshHistory } = useHistory();
  const invalidateHistory = useInvalidateHistory();
  const chat = useChat();
  const {
    messages,
    streamingContent,
    isStreaming,
    statusMessage,
    statusStep,
    completedStatusSteps,
    clarificationQuestions,
    planDraft,
    plan,
    planStatus,
    viewMode,
    firstUserMessage,
    conversationId,
    planId,
    error,
    setError,
    setViewMode,
    setPlan,
    reset,
    sendMessage,
    hydrateFromConversation,
  } = chat;

  const isNewChat = routeId === NEW_CHAT_ROUTE_ID;
  const activeConversationId =
    !isNewChat && routeId ? routeId : conversationId ?? undefined;
  const canDelete = !!activeConversationId && !isNewChat;

  const conversationTitle =
    plan?.title ??
    planDraft?.title ??
    clipTitle(firstUserMessage ?? "Conversation", 80);

  const deleteMutation = useMutation({
    mutationFn: deleteConversation,
    onSuccess: () => {
      setOptionsOpen(false);
      invalidateHistory();
      reset();
      router.replace("/");
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Failed to delete conversation");
      setOptionsOpen(false);
    },
  });

  useEffect(() => {
    if (isNewChat) {
      setLoading(false);
      return;
    }

    if (!routeId) return;

    const store = useChatStore.getState();
    if (store.conversationId === routeId && store.messages.length > 0) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setHydrateError(null);
      try {
        reset();
        await hydrateFromConversation(routeId);
      } catch (err) {
        if (!cancelled) {
          setHydrateError(err instanceof Error ? err.message : "Failed to load conversation");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [routeId, isNewChat]);

  useEffect(() => {
    if (isNewChat && conversationId) {
      router.replace(`/chat/${conversationId}`);
    }
  }, [isNewChat, conversationId]);

  useEffect(() => {
    if (
      planStatus === "draft" &&
      planId &&
      planDraft &&
      !isStreaming &&
      autoOpenedPlanIdRef.current !== planId
    ) {
      autoOpenedPlanIdRef.current = planId;
      setPlanSheetOpen(true);
    }
  }, [planStatus, planId, planDraft, isStreaming]);

  const handleOpenDrawer = useCallback(() => {
    Keyboard.dismiss();
    void refreshHistory();
    setDrawerOpen(true);
  }, [refreshHistory]);

  const handleNewChat = useCallback(() => {
    Keyboard.dismiss();
    reset();
    autoOpenedPlanIdRef.current = null;
    void clearSession();
    router.replace("/");
  }, [reset]);

  const handlePlanUpdated = useCallback(
    (updated: Plan) => {
      setPlan(updated);
      invalidateHistory();
    },
    [setPlan, invalidateHistory],
  );

  const handleDelete = useCallback(() => {
    if (!canDelete || !activeConversationId) return;
    deleteMutation.mutate(activeConversationId);
  }, [canDelete, activeConversationId, deleteMutation]);

  const showViewToggle = planStatus === "active";
  const showDraftButton = planStatus === "draft" && !!planDraft;
  const showClarification = !!clarificationQuestions?.length && !isStreaming;
  const showChatInput = planStatus !== "active" || viewMode === "chat";

  const handleSend = async () => {
    const message = input.trim();
    if (!message || isStreaming) return;
    Keyboard.dismiss();
    setInput("");
    await sendMessage(message, {
      conversationId: activeConversationId,
      planId: planId ?? undefined,
    });
  };

  const handleClarificationSubmit = async (answers: string) => {
    Keyboard.dismiss();
    await sendMessage(answers, {
      conversationId: activeConversationId,
      planId: planId ?? undefined,
    });
  };

  const handleClarificationSkip = async () => {
    Keyboard.dismiss();
    await sendMessage("Skip clarification — use reasonable defaults", {
      conversationId: activeConversationId,
      planId: planId ?? undefined,
    });
  };

  const handleUploadResume = async (uri: string, name: string) => {
    await uploadResume(uri, name);
    setToast("Resume uploaded — allow a moment for processing");
    setTimeout(() => setToast(null), 4000);
  };

  const footer = showClarification ? (
    <ClarificationForm
      questions={clarificationQuestions}
      onSubmit={handleClarificationSubmit}
      onSkip={handleClarificationSkip}
      disabled={isStreaming}
    />
  ) : showChatInput ? (
    <>
      {showDraftButton && planId ? (
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            setPlanSheetOpen(true);
          }}
          style={[styles.viewPlanButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.viewPlanText, { color: colors.onPrimary, fontFamily: fonts.bodySemiBold }]}>
            View plan
          </Text>
        </Pressable>
      ) : null}
      <ChatBox
        value={input}
        onChange={setInput}
        onSend={handleSend}
        onUploadResume={handleUploadResume}
        disabled={isStreaming}
      />
    </>
  ) : null;

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader
        onOpenDrawer={handleOpenDrawer}
        onNewChat={handleNewChat}
        onOpenOptions={() => setOptionsOpen(true)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showViewToggle={showViewToggle}
        showChatActions
      />

      {hydrateError ? (
        <ErrorBanner
          message={hydrateError}
          onRetry={() => routeId && hydrateFromConversation(routeId)}
        />
      ) : null}
      {error ? (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      ) : null}
      {toast ? <ToastBanner message={toast} onDismiss={() => setToast(null)} /> : null}

      <KeyboardScreen footer={footer}>
        <View style={styles.content}>
          {planStatus === "active" && viewMode === "plan" && plan ? (
            <PlanView
              plan={plan}
              planId={plan._id}
              interactive
              onPlanUpdated={handlePlanUpdated}
            />
          ) : (
            <MessageList
              messages={messages}
              streamingContent={streamingContent}
              isStreaming={isStreaming}
              statusMessage={statusMessage}
              statusStep={statusStep}
              completedStatusSteps={completedStatusSteps}
            />
          )}
        </View>
      </KeyboardScreen>

      <HistoryDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={items}
        loading={historyLoading && items.length === 0}
        onSelect={(selectedId) => router.replace(`/chat/${selectedId}`)}
        onNewChat={() => {
          reset();
          void clearSession();
          setDrawerOpen(false);
          router.replace("/");
        }}
      />

      <ChatOptionsMenu
        visible={optionsOpen}
        title={conversationTitle}
        onClose={() => setOptionsOpen(false)}
        onDelete={handleDelete}
        deleting={deleteMutation.isPending}
        canDelete={canDelete}
      />

      <PlanDraftSheet
        visible={planSheetOpen}
        planId={planId ?? undefined}
        onClose={() => setPlanSheetOpen(false)}
        onApproved={() => invalidateHistory()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  viewPlanButton: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  viewPlanText: {
    fontSize: 15,
  },
});
