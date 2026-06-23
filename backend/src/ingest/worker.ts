import { Worker } from "bullmq";
import { redis } from "../db/redis.js";
import { chunkFile } from "./chunker.js";
import { getResumeVectorStore } from "./embedder.js";
import { ingestGitHubProjects } from "./github-ingest.js";

const worker = new Worker(
  "ingest",
  async (job) => {
    const data = JSON.parse(job.data);

    if (job.name === "github-ingest") {
      const count = await ingestGitHubProjects(data.projects || []);
      console.log(`Ingested ${count} GitHub projects`);
      return;
    }

    const { filePath, fileName, fileType } = data;
    const vectorStore = await getResumeVectorStore();
    const baseMetaData = {
      source: fileName,
      file_type: fileType,
    };
    const docs = await chunkFile(filePath, fileType, baseMetaData);
    await vectorStore.addDocuments(docs);
  },
  { connection: redis, concurrency: 100 },
);

worker.on("failed", (job, err) => {
  console.log(`${job?.id || "Job"} has failed with ${err.message}`);
});

console.log("Ingest worker started");
