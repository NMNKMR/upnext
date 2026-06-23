import { Router, Request, Response } from "express";
import {
  activatePlan,
  createPlan,
  getPlanById,
  listPlans,
  updateTaskProgress,
} from "../services/plan.service.js";
import type { PlanDraft } from "../types/index.js";

const router = Router();

router.get("/plans", async (_req: Request, res: Response) => {
  const plans = await listPlans();
  res.json(plans);
});

router.get("/plans/:id", async (req: Request, res: Response) => {
  const plan = await getPlanById(String(req.params.id));
  if (!plan) {
    return res.status(404).json({ error: "Plan not found" });
  }
  res.json(plan);
});

router.post("/plans/:id/activate", async (req: Request, res: Response) => {
  const plan = await activatePlan(String(req.params.id));
  if (!plan) {
    return res.status(404).json({ error: "Plan not found" });
  }
  res.json(plan);
});

router.post("/plans", async (req: Request, res: Response) => {
  const { plan, conversationId, status, planId } = req.body as {
    plan?: PlanDraft;
    conversationId?: string;
    status?: "draft" | "active" | "completed";
    planId?: string;
  };

  if (planId) {
    const activated = await activatePlan(planId);
    if (!activated) {
      return res.status(404).json({ error: "Plan not found" });
    }
    return res.json(activated);
  }

  if (!plan?.title || !plan?.goal || !plan?.estimatedDuration || !plan?.phases) {
    return res.status(400).json({
      error:
        "plan with title, goal, estimatedDuration, and phases is required, or pass planId to activate a draft",
    });
  }

  const created = await createPlan({ plan, conversationId, status });
  res.status(201).json(created);
});

router.patch(
  "/plans/:planId/tasks/:taskId",
  async (req: Request, res: Response) => {
    const { completed } = req.body as { completed?: boolean };

    if (typeof completed !== "boolean") {
      return res.status(400).json({ error: "completed boolean is required" });
    }

    const updated = await updateTaskProgress(
      String(req.params.planId),
      String(req.params.taskId),
      completed,
    );

    if (!updated) {
      return res.status(404).json({ error: "Plan or task not found" });
    }

    res.json(updated);
  },
);

export default router;
