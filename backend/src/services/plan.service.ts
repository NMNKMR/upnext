import { Types } from "mongoose";
import type { PlanDraft } from "../agents/schemas.js";
import {
  Plan,
  calculatePlanProgress,
  type PlanDocument,
} from "../models/plan.model.js";

export async function listPlans() {
  return Plan.find()
    .sort({ updatedAt: -1 })
    .select("title goal estimatedDuration progress status conversationId createdAt updatedAt")
    .lean();
}

export async function getPlanById(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  return Plan.findById(id).lean();
}

export async function getDraftForConversation(conversationId: string) {
  if (!Types.ObjectId.isValid(conversationId)) return null;
  return Plan.findOne({
    conversationId: new Types.ObjectId(conversationId),
    status: "draft",
  })
    .sort({ updatedAt: -1 })
    .lean();
}

export async function deletePlansByConversationId(
  conversationId: string,
): Promise<number> {
  if (!Types.ObjectId.isValid(conversationId)) return 0;

  const result = await Plan.deleteMany({
    conversationId: new Types.ObjectId(conversationId),
  });

  return result.deletedCount;
}

function mapPhases(phases: PlanDraft["phases"]) {
  return phases.map((phase) => ({
    title: phase.title,
    objectives: phase.objectives?.length ? phase.objectives : [],
    days: phase.days.map((day) => ({
      title: day.title,
      tasks: day.tasks.map((task) => ({
        title: task.title,
        description: task.description || undefined,
        resources: task.resources?.length ? task.resources : [],
        estimatedTime: task.estimatedTime || undefined,
        completed: false,
      })),
    })),
  }));
}

export async function upsertDraftPlan(input: {
  plan: PlanDraft;
  conversationId: string;
  planId?: string;
}) {
  if (input.planId && Types.ObjectId.isValid(input.planId)) {
    const existing = await Plan.findById(input.planId);
    if (existing) {
      existing.title = input.plan.title;
      existing.goal = input.plan.goal;
      existing.estimatedDuration = input.plan.estimatedDuration;
      existing.phases = mapPhases(input.plan.phases) as PlanDocument["phases"];
      existing.status = "draft";
      existing.conversationId = new Types.ObjectId(input.conversationId);
      await existing.save();
      return existing;
    }
  }

  return Plan.create({
    title: input.plan.title,
    goal: input.plan.goal,
    estimatedDuration: input.plan.estimatedDuration,
    progress: 0,
    status: "draft",
    conversationId: new Types.ObjectId(input.conversationId),
    phases: mapPhases(input.plan.phases),
  });
}

export async function activatePlan(planId: string) {
  if (!Types.ObjectId.isValid(planId)) return null;

  const plan = await Plan.findById(planId);
  if (!plan) return null;

  plan.status = "active";
  await plan.save();
  return plan;
}

export async function createPlan(input: {
  plan: PlanDraft;
  conversationId?: string;
  status?: PlanDocument["status"];
}) {
  return Plan.create({
    title: input.plan.title,
    goal: input.plan.goal,
    estimatedDuration: input.plan.estimatedDuration,
    progress: 0,
    status: input.status || "active",
    conversationId: input.conversationId
      ? new Types.ObjectId(input.conversationId)
      : undefined,
    phases: mapPhases(input.plan.phases),
  });
}

export async function resolvePlanForContext(input: {
  planId?: string;
  conversationId?: string;
}) {
  if (input.planId) {
    const plan = await getPlanById(input.planId);
    if (plan) return plan;
  }

  if (input.conversationId) {
    return getDraftForConversation(input.conversationId);
  }

  return null;
}

export async function updateTaskProgress(
  planId: string,
  taskId: string,
  completed: boolean,
) {
  if (!Types.ObjectId.isValid(planId) || !Types.ObjectId.isValid(taskId)) {
    return null;
  }

  const plan = await Plan.findById(planId);
  if (!plan) return null;

  let taskFound = false;

  for (const phase of plan.phases) {
    for (const day of phase.days) {
      for (const task of day.tasks) {
        if (task._id.toString() === taskId) {
          task.completed = completed;
          task.completedAt = completed ? new Date() : undefined;
          taskFound = true;
          break;
        }
      }
      if (taskFound) break;
    }
    if (taskFound) break;
  }

  if (!taskFound) return null;

  plan.progress = calculatePlanProgress(plan.phases);
  if (plan.progress === 100) {
    plan.status = "completed";
  } else if (plan.status === "completed") {
    plan.status = "active";
  }

  await plan.save();
  return plan;
}

export function formatPlanForContext(
  plan: PlanDocument | Record<string, unknown>,
) {
  const typedPlan = plan as PlanDocument;
  const phases = typedPlan.phases || [];
  const lines: string[] = [
    `Plan ID: ${typedPlan._id}`,
    `Status: ${typedPlan.status}`,
    `Title: ${typedPlan.title}`,
    `Goal: ${typedPlan.goal}`,
    `Duration: ${typedPlan.estimatedDuration}`,
    `Progress: ${typedPlan.progress}%`,
  ];

  for (const phase of phases) {
    lines.push(`\n${phase.title}`);
    if (phase.objectives?.length) {
      lines.push(`Objectives: ${phase.objectives.join(", ")}`);
    }
    for (const day of phase.days) {
      lines.push(`  ${day.title}`);
      for (const task of day.tasks) {
        const status = task.completed ? "[x]" : "[ ]";
        lines.push(`    ${status} ${task.title} (id: ${task._id})`);
      }
    }
  }

  return lines.join("\n");
}

export function planDocumentToDraft(
  plan: PlanDocument | Record<string, unknown>,
): PlanDraft {
  const typedPlan = plan as PlanDocument;
  return {
    title: typedPlan.title,
    goal: typedPlan.goal,
    estimatedDuration: typedPlan.estimatedDuration,
    phases: typedPlan.phases.map((phase) => ({
      title: phase.title,
      objectives: phase.objectives || [],
      days: phase.days.map((day) => ({
        title: day.title,
        tasks: day.tasks.map((task) => ({
          title: task.title,
          description: task.description ?? "",
          resources: task.resources || [],
          estimatedTime: task.estimatedTime ?? "",
        })),
      })),
    })),
  };
}
