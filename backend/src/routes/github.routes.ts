import { Router, Request, Response } from "express";
import { addToQueue } from "../ingest/queue.js";
import { fetchGitHubProjects } from "../services/github.service.js";

const router = Router();

router.post("/github/sync", async (_req: Request, res: Response) => {
  const githubToken = process.env.GITHUB_TOKEN;

  if (!githubToken) {
    return res.status(500).json({
      error: "GITHUB_TOKEN is not configured on the server",
    });
  }

  try {
    const projects = await fetchGitHubProjects(githubToken);

    await addToQueue("github-ingest", { projects });

    res.status(202).json({
      message: "GitHub sync queued",
      repositoryCount: projects.length,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "GitHub sync failed";
    res.status(502).json({ error: message });
  }
});

export default router;
