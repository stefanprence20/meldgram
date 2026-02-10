import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "@/shared/config";
import { QUEUE_NAME, type MediaJobData, JOB_NAMES } from "./jobs";

const connection = new IORedis(config.redis.url, { maxRetriesPerRequest: null });

const mediaQueue = new Queue<MediaJobData>(QUEUE_NAME, { connection });

export async function enqueueMediaJob(data: MediaJobData) {
  return mediaQueue.add(JOB_NAMES.PROCESS_MEDIA, data, {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  });
}

export { mediaQueue };
