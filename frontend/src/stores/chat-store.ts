import { create } from "zustand";
import type {
  ChatMessage,
  Plan,
  PlanDraft,
} from "@/lib/types/api";

export type ViewMode = "chat" | "plan";

interface ChatState {
  conversationId: string | null;
  planId: string | null;
  plan: Plan | null;
  planDraft: PlanDraft | null;
  planStatus: "draft" | "active" | "completed" | null;
  messages: ChatMessage[];
  clarificationQuestions: string[] | null;
  isStreaming: boolean;
  streamingContent: string;
  statusMessage: string | null;
  statusStep: string | null;
  completedStatusSteps: string[];
  suppressAssistantStreaming: boolean;
  error: string | null;
  viewMode: ViewMode;
  firstUserMessage: string | null;

  reset: () => void;
  setConversationId: (id: string) => void;
  setPlanId: (id: string) => void;
  setPlan: (plan: Plan | null) => void;
  setPlanDraft: (draft: PlanDraft | null) => void;
  setPlanStatus: (status: ChatState["planStatus"]) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addUserMessage: (content: string) => void;
  startAssistantMessage: () => void;
  appendStreamingToken: (text: string) => void;
  finalizeAssistantMessage: () => void;
  finalizeClarificationMessage: () => void;
  setClarificationQuestions: (questions: string[] | null) => void;
  setStatusMessage: (message: string | null, step?: string | null) => void;
  setIsStreaming: (value: boolean) => void;
  setError: (error: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setFirstUserMessage: (message: string) => void;
}

let messageCounter = 0;

function nextMessageId() {
  messageCounter += 1;
  return `msg-${messageCounter}`;
}

const initialState = {
  conversationId: null,
  planId: null,
  plan: null,
  planDraft: null,
  planStatus: null,
  messages: [],
  clarificationQuestions: null,
  isStreaming: false,
  streamingContent: "",
  statusMessage: null,
  statusStep: null,
  completedStatusSteps: [],
  suppressAssistantStreaming: false,
  error: null,
  viewMode: "chat" as ViewMode,
  firstUserMessage: null,
};

export const useChatStore = create<ChatState>((set, get) => ({
  ...initialState,

  reset: () => set({ ...initialState, viewMode: "chat" }),

  setConversationId: (id) => set({ conversationId: id }),
  setPlanId: (id) => set({ planId: id }),
  setPlan: (plan) =>
    set({
      plan,
      planId: plan?._id ?? get().planId,
      planStatus: plan?.status ?? get().planStatus,
      planDraft: plan ? null : get().planDraft,
      viewMode: plan?.status === "active" ? "plan" : get().viewMode,
    }),
  setPlanDraft: (draft) => set({ planDraft: draft }),
  setPlanStatus: (status) => set({ planStatus: status }),
  setMessages: (messages) => set({ messages }),
  addUserMessage: (content) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { id: nextMessageId(), role: "user", content },
      ],
      firstUserMessage: state.firstUserMessage ?? content,
    })),
  startAssistantMessage: () =>
    set({
      isStreaming: true,
      streamingContent: "",
      statusMessage: null,
      statusStep: null,
      completedStatusSteps: [],
      suppressAssistantStreaming: false,
      clarificationQuestions: null,
    }),
  appendStreamingToken: (text) =>
    set((state) => {
      if (state.suppressAssistantStreaming) return state;
      return {
        streamingContent: state.streamingContent + text,
        statusMessage: null,
        statusStep: null,
        completedStatusSteps: state.completedStatusSteps,
      };
    }),
  finalizeAssistantMessage: () =>
    set((state) => {
      if (!state.streamingContent) {
        return { isStreaming: false, streamingContent: "", statusMessage: null };
      }
      return {
        messages: [
          ...state.messages,
          {
            id: nextMessageId(),
            role: "assistant",
            content: state.streamingContent,
          },
        ],
        isStreaming: false,
        streamingContent: "",
        statusMessage: null,
        suppressAssistantStreaming: false,
      };
    }),
  finalizeClarificationMessage: () =>
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id: nextMessageId(),
          role: "assistant",
          content: "I need a few quick details before I build your plan.",
        },
      ],
      isStreaming: false,
      streamingContent: "",
      statusMessage: null,
      suppressAssistantStreaming: false,
    })),
  setClarificationQuestions: (questions) =>
    set((state) => ({
      clarificationQuestions: questions,
      suppressAssistantStreaming: questions ? true : state.suppressAssistantStreaming,
      streamingContent: questions ? "" : state.streamingContent,
    })),
  setStatusMessage: (message, step) =>
    set((state) => {
      const completed = [...state.completedStatusSteps];
      if (
        state.statusStep &&
        step &&
        state.statusStep !== step &&
        !completed.includes(state.statusStep)
      ) {
        completed.push(state.statusStep);
      }

      return {
        statusMessage: message,
        statusStep: step ?? state.statusStep,
        completedStatusSteps: completed,
      };
    }),
  setIsStreaming: (value) => set({ isStreaming: value }),
  setError: (error) => set({ error }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setFirstUserMessage: (message) => set({ firstUserMessage: message }),
}));
