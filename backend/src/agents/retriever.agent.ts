import { Document } from "@langchain/core/documents";
import { qdrant } from "../db/qdrant.js";
import { embeddings } from "../ingest/embedder.js";

export async function retrieve(
  query: string,
  collectionName: string,
  topK: number = 5,
): Promise<Document[]> {
  const queryVector = await embeddings.embedQuery(query);

  const results = await qdrant.search(collectionName, {
    vector: queryVector,
    limit: topK,
    with_payload: true,
    score_threshold: 0.5,
  });

  return results.map((result) => ({
    pageContent:
      (result.payload?.content as string) ||
      (result.payload?.pageContent as string) ||
      "",
    metadata: (result.payload?.metadata as object) || {},
  }));
}

export function getResumesCollection() {
  return process.env.QDRANT_RESUMES_COLLECTION || "resumes";
}

export function getProjectsCollection() {
  return process.env.QDRANT_PROJECTS_COLLECTION || "projects";
}
