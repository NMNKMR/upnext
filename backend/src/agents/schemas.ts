import { z } from "zod";

export const INTENT_VALUES = [
  "learn_topic",
  "build_project",
  "career_guidance",
  "revise_plan",
  "continue_plan",
  "update_progress",
  "general",
] as const;

export type Intent = (typeof INTENT_VALUES)[number];

export const intentSchema = z.enum(INTENT_VALUES);

export const intentClassificationSchema = z.object({
  intent: intentSchema,
  reasoning: z.string(),
});

export const planTaskDraftSchema = z.object({
  title: z.string(),
  description: z.string().describe("Task description; use empty string if none"),
  resources: z
    .array(z.string())
    .describe("Helpful links or resources; use empty array if none"),
  estimatedTime: z
    .string()
    .describe("Estimated time for the task; use empty string if unknown"),
});

export const planDayDraftSchema = z.object({
  title: z.string(),
  tasks: z.array(planTaskDraftSchema),
});

export const planPhaseDraftSchema = z.object({
  title: z.string(),
  objectives: z
    .array(z.string())
    .describe("Phase objectives; use empty array if none"),
  days: z.array(planDayDraftSchema),
});

export const planDraftSchema = z.object({
  title: z.string(),
  goal: z.string(),
  estimatedDuration: z.string(),
  phases: z.array(planPhaseDraftSchema),
});

export type PlanDraft = z.infer<typeof planDraftSchema>;

export const INITIAL_PLANNING_INTENTS = new Set<Intent>([
  "learn_topic",
  "build_project",
  "career_guidance",
]);

export const PLAN_AWARE_INTENTS = new Set<Intent>([
  "revise_plan",
  "continue_plan",
  "update_progress",
]);

export function isInitialPlanningIntent(intent?: Intent): boolean {
  return intent !== undefined && INITIAL_PLANNING_INTENTS.has(intent);
}

export function isReviseIntent(intent?: Intent): boolean {
  return intent === "revise_plan";
}

export function isPlanAwareIntent(intent?: Intent): boolean {
  return intent !== undefined && PLAN_AWARE_INTENTS.has(intent);
}

export interface ContextNeeds {
  resume: boolean;
  memory: boolean;
  projects: boolean;
  plan: boolean;
}

export function getContextNeeds(intent?: Intent): ContextNeeds {
  switch (intent) {
    case "learn_topic":
      return { resume: true, memory: true, projects: false, plan: false };
    case "build_project":
      return { resume: true, memory: true, projects: true, plan: false };
    case "career_guidance":
      return { resume: true, memory: true, projects: true, plan: false };
    case "revise_plan":
    case "continue_plan":
    case "update_progress":
      return { resume: false, memory: true, projects: false, plan: true };
    default:
      return { resume: false, memory: true, projects: false, plan: false };
  }
}

export function needsWebResearch(intent?: Intent): boolean {
  return isInitialPlanningIntent(intent);
}

export function needsPlanGeneration(intent?: Intent): boolean {
  return isInitialPlanningIntent(intent) || isReviseIntent(intent);
}
