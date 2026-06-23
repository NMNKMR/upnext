import { Queue } from "bullmq";
import { redis } from "../db/redis.js";

const queue = new Queue("ingest", {
  connection: redis,
});

export const addToQueue = async (jobName: string, data: object) => {
  await queue.add(jobName, JSON.stringify(data));
}
