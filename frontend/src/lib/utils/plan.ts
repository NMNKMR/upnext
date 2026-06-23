import type { Plan, PlanDraft } from "@/lib/types/api";

function normalizeTasks(tasks: unknown) {
  if (!Array.isArray(tasks)) return [];
  return tasks.map((task) => {
    if (!task || typeof task !== "object") {
      return {
        title: "Task",
        description: "",
        resources: [],
        estimatedTime: "",
      };
    }
    const record = task as Record<string, unknown>;
    return {
      title: typeof record.title === "string" ? record.title : "Task",
      description: typeof record.description === "string" ? record.description : "",
      resources: Array.isArray(record.resources)
        ? record.resources.filter((r): r is string => typeof r === "string")
        : [],
      estimatedTime: typeof record.estimatedTime === "string" ? record.estimatedTime : "",
      ...("_id" in record && typeof record._id === "string"
        ? { _id: record._id, completed: Boolean(record.completed) }
        : {}),
    };
  });
}

export function computePlanProgress(plan: Plan | PlanDraft): number | null {
  if ("progress" in plan && typeof plan.progress === "number") {
    return Math.round(plan.progress);
  }

  let total = 0;
  let completed = 0;

  for (const phase of plan.phases ?? []) {
    for (const day of phase.days ?? []) {
      for (const task of day.tasks ?? []) {
        total += 1;
        if ("completed" in task && task.completed) completed += 1;
      }
    }
  }

  if (total === 0) return null;
  return Math.round((completed / total) * 100);
}

export function normalizePlanDraft(plan: Plan | PlanDraft): Plan | PlanDraft {
  const phases = Array.isArray(plan.phases) ? plan.phases : [];

  return {
    ...plan,
    title: typeof plan.title === "string" ? plan.title : "Untitled plan",
    goal: typeof plan.goal === "string" ? plan.goal : "",
    estimatedDuration:
      typeof plan.estimatedDuration === "string" ? plan.estimatedDuration : "",
    phases: phases.map((phase) => {
      const record = phase as unknown as Record<string, unknown>;
      return {
        title: typeof record.title === "string" ? record.title : "Phase",
        objectives: Array.isArray(record.objectives)
          ? record.objectives.filter((o): o is string => typeof o === "string")
          : [],
        days: Array.isArray(record.days)
          ? record.days.map((day) => {
              const dayRecord = day as Record<string, unknown>;
              return {
                title: typeof dayRecord.title === "string" ? dayRecord.title : "Day",
                tasks: normalizeTasks(dayRecord.tasks),
              };
            })
          : [],
      };
    }),
  };
}
