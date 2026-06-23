import { tool } from "@langchain/core/tools";
import { z } from "zod";

interface TavilyResult {
  title?: string;
  content?: string;
  url?: string;
}

export async function searchWeb(query: string, maxResults = 5): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return "Web search is unavailable: TAVILY_API_KEY is not configured.";
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: maxResults,
      include_answer: true,
      search_depth: "advanced",
    }),
  });

  if (!response.ok) {
    return `Web search failed: ${response.statusText}`;
  }

  const data = (await response.json()) as {
    answer?: string;
    results?: TavilyResult[];
  };

  const parts: string[] = [];
  if (data.answer) {
    parts.push(`Summary: ${data.answer}`);
  }

  for (const result of data.results || []) {
    parts.push(
      `- ${result.title || "Untitled"}\n  ${result.content || ""}\n  ${result.url || ""}`,
    );
  }

  return parts.join("\n\n") || "No web results found.";
}

export const webSearch = tool(
  async ({ query }) => searchWeb(query),
  {
    name: "web_search",
    description:
      "Search the web for latest tutorials, trends, and resources relevant to learning or project planning.",
    schema: z.object({
      query: z.string().describe("The web search query"),
    }),
  },
);

export const WEB_TOOLS = [webSearch];
