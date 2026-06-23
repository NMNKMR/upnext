import { OpenAIEmbeddings } from "@langchain/openai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { qdrant } from "../db/qdrant.js";

export const embeddings = new OpenAIEmbeddings({
  model: process.env.OPENAI_EMBED_MODEL || "text-embedding-3-small",
  apiKey: process.env.OPENAI_API_KEY,
});

export function getResumesCollection() {
  return process.env.QDRANT_RESUMES_COLLECTION || "resumes";
}

export function getProjectsCollection() {
  return process.env.QDRANT_PROJECTS_COLLECTION || "projects";
}

export async function getResumeVectorStore() {
  return QdrantVectorStore.fromExistingCollection(embeddings, {
    client: qdrant,
    collectionName: getResumesCollection(),
  });
}

export async function getProjectsVectorStore() {
  return QdrantVectorStore.fromExistingCollection(embeddings, {
    client: qdrant,
    collectionName: getProjectsCollection(),
  });
}

export const vectorStore = await getResumeVectorStore();
