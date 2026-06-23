import { Queue } from "bullmq";
import { redis } from "../db/redis.js";

const queue = new Queue("ingest", { connection: redis });

const before = await queue.getJobCounts(
  "waiting",
  "active",
  "delayed",
  "failed",
  "completed",
);
console.log("Job counts before:", before);

// Removes ALL jobs (waiting, active, delayed, failed, completed) and the queue's keys.
await queue.obliterate({ force: true });
console.log("✓ ingest queue obliterated");

await queue.close();
await redis.quit();
process.exit(0);
