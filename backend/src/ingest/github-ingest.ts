import { Document } from "@langchain/core/documents";
import {
  buildProjectContent,
  type GitHubProjectDocument,
} from "../services/github.service.js";
import { getProjectsVectorStore } from "./embedder.js";

export async function ingestGitHubProjects(
  projects: GitHubProjectDocument[],
): Promise<number> {
  const vectorStore = await getProjectsVectorStore();
  const documents = projects.map(
    (project) =>
      new Document({
        pageContent: buildProjectContent(project),
        metadata: {
          source: project.repoName,
          repo_name: project.repoName,
          description: project.description,
          topics: project.topics,
          languages: project.languages,
          url: project.url,
          created_at: project.createdAt,
          updated_at: project.updatedAt,
        },
      }),
  );

  if (documents.length === 0) return 0;

  await vectorStore.addDocuments(documents);
  return documents.length;
}
