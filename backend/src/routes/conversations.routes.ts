import { Router, Request, Response } from "express";
import {
  deleteConversationAndPlans,
  getConversationById,
  listConversations,
} from "../services/conversation.service.js";

const router = Router();

router.get("/conversations", async (_req: Request, res: Response) => {
  const conversations = await listConversations();
  res.json(conversations);
});

router.get("/conversations/:id", async (req: Request, res: Response) => {
  const conversation = await getConversationById(String(req.params.id));
  if (!conversation) {
    return res.status(404).json({ error: "Conversation not found" });
  }
  res.json(conversation);
});

router.delete("/conversations/:id", async (req: Request, res: Response) => {
  const result = await deleteConversationAndPlans(String(req.params.id));

  if (!result) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  res.json({
    message: "Conversation and associated plans deleted",
    conversationId: result.conversationId,
    plansDeleted: result.plansDeleted,
  });
});

export default router;
