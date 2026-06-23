import { Router, Request, Response } from "express";
import { runPlanner } from "../agents/graph.js";

const router = Router();

function streamText(
  res: Response,
  send: (event: string, data: unknown) => void,
  text: string,
) {
  const chunks = text.match(/[^\s]+\s*|\s+/g) || [text];
  for (const chunk of chunks) {
    send("token", { text: chunk });
    if (typeof (res as Response & { flush?: () => void }).flush === "function") {
      (res as Response & { flush: () => void }).flush();
    }
  }
}

router.post("/chat", async (req: Request, res: Response) => {
  const { message, conversationId, planId } = req.body;

  if (!message) {
    return res.status(400).json({ error: "message is required" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    if (typeof (res as Response & { flush?: () => void }).flush === "function") {
      (res as Response & { flush: () => void }).flush();
    }
  };

  try {
    const result = await runPlanner({
      message,
      conversationId,
      planId,
      onStatus: (statusMessage, step) => {
        send("status", { message: statusMessage, step });
      },
    });

    if (result.clarificationNeeded && result.clarificationQuestions.length) {
      send("clarification", { questions: result.clarificationQuestions });
    }

    if (result.generatedPlan) {
      send("plan_draft", {
        plan: result.generatedPlan,
        planId: result.savedPlanId,
      });
    }

    if (result.webSearchUsed) {
      send("tool_call", {
        name: "web_search",
        query: result.webSearchQuery,
      });
    }

    streamText(res, send, result.finalResponse);

    send("done", {
      conversationId: result.conversationId,
      planId: result.savedPlanId || planId,
      clarificationNeeded: result.clarificationNeeded,
      hasPlanDraft: Boolean(result.generatedPlan),
    });
  } catch (err: unknown) {
    const messageText =
      err instanceof Error ? err.message : "Unknown error occurred";
    send("error", { message: messageText });
  } finally {
    res.end();
  }
});

export default router;
