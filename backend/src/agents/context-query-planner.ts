import { z } from "zod";
import { createChatModel } from "./model.js";
import type { ContextNeeds, Intent } from "./schemas.js";

export const contextQueryPlanSchema = z.object({
  resumeQuery: z
    .string()
    .describe(
      "Semantic search query to find relevant skills, experience, and strengths in the user's resume. Include transferable or adjacent skills, not only exact keywords from the user message.",
    ),
  projectQuery: z
    .string()
    .describe(
      "Semantic search query to find relevant past GitHub projects, tech stack, and build experience. Include related technologies and domains.",
    ),
});

export type ContextQueryPlan = z.infer<typeof contextQueryPlanSchema>;

export async function planRetrievalQueries(input: {
  userMessage: string;
  intent?: Intent;
  needs: Pick<ContextNeeds, "resume" | "projects">;
}): Promise<{ resumeQuery: string; projectQuery: string }> {
  const fallback = input.userMessage;

  if (!input.needs.resume && !input.needs.projects) {
    return { resumeQuery: fallback, projectQuery: fallback };
  }

  const model = createChatModel(0).withStructuredOutput(contextQueryPlanSchema);

  const sources = [
    input.needs.resume ? "resume" : null,
    input.needs.projects ? "projects" : null,
  ]
    .filter(Boolean)
    .join(" and ");

  try {
    const result = await model.invoke([
      {
        role: "system",
        content: `You write semantic search queries for a personal knowledge base.
The user's message may not match how their resume or projects are worded.
Expand to adjacent skills, domains, and transferable experience.

Examples:
- User wants SQL learning → also search for databases, MongoDB, NoSQL, data modeling, backend
- User wants LangGraph → also search for LangChain, AI agents, Python, Node, OpenAI
- User wants mobile apps → also search for React Native, Expo, frontend, JavaScript

Return concise keyword-rich queries, not full sentences.`,
      },
      {
        role: "user",
        content: `Intent: ${input.intent || "general"}
User message: ${input.userMessage}
Retrieve from: ${sources}`,
      },
    ]);

    return {
      resumeQuery: input.needs.resume ? result.resumeQuery : fallback,
      projectQuery: input.needs.projects ? result.projectQuery : fallback,
    };
  } catch {
    return { resumeQuery: fallback, projectQuery: fallback };
  }
}
