export const PLANNER_STEP_LABELS: Record<string, string> = {
  classifyIntent: "Understanding your request",
  gatherContext: "Collecting your context",
  checkClarification: "Checking if I need more info",
  webResearch: "Searching the web",
  generatePlan: "Generating your plan",
  composeResponse: "Composing response",
};

export function getPlannerStepLabel(step?: string | null, fallback?: string) {
  if (step && PLANNER_STEP_LABELS[step]) return PLANNER_STEP_LABELS[step];
  return fallback ?? "Thinking...";
}
