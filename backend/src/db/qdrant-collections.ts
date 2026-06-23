import { qdrant } from "./qdrant.js";

const VECTOR_SIZE = 1536;

export async function ensureQdrantCollections(): Promise<void> {
  const collections = [
    process.env.QDRANT_RESUMES_COLLECTION || "resumes",
    process.env.QDRANT_PROJECTS_COLLECTION || "projects",
  ];

  for (const name of collections) {
    const exists = await qdrant.collectionExists(name);
    if (!exists.exists) {
      await qdrant.createCollection(name, {
        vectors: { size: VECTOR_SIZE, distance: "Cosine" },
      });
      console.log(`Created Qdrant collection: ${name}`);
    }
  }
}
