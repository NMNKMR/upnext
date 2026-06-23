import {
  getProjectsCollection,
  getResumesCollection,
  retrieve,
} from "../agents/retriever.agent.js";

export async function searchResumeContent(query: string): Promise<string> {
  const docs = await retrieve(query, getResumesCollection());
  if (docs.length === 0) return "No relevant resume content found.";

  return docs
    .map(
      (doc, index) =>
        `[${index + 1}] (source: ${doc.metadata.source || "resume"}) ${doc.pageContent}`,
    )
    .join("\n\n");
}

export async function searchProjectsContent(query: string): Promise<string> {
  const docs = await retrieve(query, getProjectsCollection());
  if (docs.length === 0) {
    return "No relevant GitHub projects found. Sync repositories via POST /api/v1/github/sync first.";
  }

  return docs
    .map((doc, index) => {
      const repoName =
        (doc.metadata as { repo_name?: string }).repo_name ||
        (doc.metadata as { source?: string }).source ||
        "project";
      return `[${index + 1}] (${repoName}) ${doc.pageContent.slice(0, 1200)}`;
    })
    .join("\n\n");
}
