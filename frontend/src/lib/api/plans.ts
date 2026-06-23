import { apiFetch } from "./client";
import type { Plan, PlanSummary } from "@/lib/types/api";

export function listPlans(): Promise<PlanSummary[]> {
  return apiFetch<PlanSummary[]>("/api/v1/plans");
}

export function getPlan(planId: string): Promise<Plan> {
  return apiFetch<Plan>(`/api/v1/plans/${planId}`);
}

export function activatePlan(planId: string): Promise<Plan> {
  return apiFetch<Plan>(`/api/v1/plans/${planId}/activate`, {
    method: "POST",
  });
}

export function updateTask(
  planId: string,
  taskId: string,
  completed: boolean,
): Promise<Plan> {
  return apiFetch<Plan>(`/api/v1/plans/${planId}/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed }),
  });
}
