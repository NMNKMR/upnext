import { AIMessage, HumanMessage } from "@langchain/core/messages";
import type { Intent } from "./schemas.js";
import type { PlannerStateType } from "./state.js";

const PLAN_AWARE_INTENTS = new Set<Intent>([
  "revise_plan",
  "continue_plan",
  "update_progress",
]);

export const CLARIFICATION_MARKER = "Before I create your roadmap";

export function isClarificationFollowUp(state: PlannerStateType): boolean {
  const priorMessages = state.messages.slice(0, -1);
  const lastMessage = priorMessages.at(-1);

  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return false;
  }

  const content =
    typeof lastMessage.content === "string"
      ? lastMessage.content
      : JSON.stringify(lastMessage.content);

  return content.includes(CLARIFICATION_MARKER);
}

export function countClarificationRounds(state: PlannerStateType): number {
  return state.messages.filter((message) => {
    if (!AIMessage.isInstance(message)) return false;
    const content =
      typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content);
    return content.includes(CLARIFICATION_MARKER);
  }).length;
}

export function getPreviouslyAskedQuestions(
  state: PlannerStateType,
): string[] {
  const questions: string[] = [];

  for (const message of state.messages) {
    if (!AIMessage.isInstance(message)) continue;

    const content =
      typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content);

    if (!content.includes(CLARIFICATION_MARKER)) continue;

    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (trimmed.startsWith("- ")) {
        questions.push(trimmed.slice(2).trim());
      }
    }
  }

  return questions;
}

export function inferPlanningIntentFromConversation(
  state: PlannerStateType,
): Intent {
  const userMessages = state.messages.filter((message) =>
    HumanMessage.isInstance(message),
  );

  const sourceText = [
    ...userMessages.map((message) => String(message.content)),
    state.userMessage,
  ]
    .join(" ")
    .toLowerCase();

  if (
    sourceText.includes("build project") ||
    sourceText.includes("build a") ||
    sourceText.includes("build an")
  ) {
    return "build_project";
  }

  if (
    sourceText.includes("career") ||
    sourceText.includes("job") ||
    sourceText.includes("interview")
  ) {
    return "career_guidance";
  }

  return "learn_topic";
}

export function applyIntentRules(
  classifiedIntent: Intent,
  state: PlannerStateType,
): Intent {
  let intent = classifiedIntent;

  if (!state.planId && PLAN_AWARE_INTENTS.has(intent)) {
    intent = inferPlanningIntentFromConversation(state);
  }

  if (
    isClarificationFollowUp(state) &&
    (intent === "general" || intent === "revise_plan")
  ) {
    intent = inferPlanningIntentFromConversation(state);
  }

  if (state.planId) {
    if (intent === "general" && isClarificationFollowUp(state)) {
      intent = inferPlanningIntentFromConversation(state);
    }
  }

  return intent;
}

export function getOriginalUserRequest(state: PlannerStateType): string {
  const firstUserMessage = state.messages.find((message) =>
    HumanMessage.isInstance(message),
  );

  if (firstUserMessage) {
    return String(firstUserMessage.content).trim();
  }

  return state.userMessage.trim();
}

export function formatRecentConversation(state: PlannerStateType): string {
  return state.messages
    .slice(-8)
    .map((message) => {
      const role = HumanMessage.isInstance(message) ? "user" : "assistant";
      return `${role}: ${message.content}`;
    })
    .join("\n");
}
