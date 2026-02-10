import { Worker } from "bullmq";
import IORedis from "ioredis";
import { QUEUE_NAME, type MediaJobData, JOB_NAMES } from "@/shared/queue/jobs";
import { mediaService } from "@/modules/media/media.service";

const connection = new IORedis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });

const worker = new Worker<MediaJobData>(
  QUEUE_NAME,
  async (job) => {
    console.log(`Processing job ${job.id}: ${job.name}`, {
      postId: job.data.postId,
      mediaType: job.data.mediaType,
    });

    if (job.name === JOB_NAMES.PROCESS_MEDIA) {
      await mediaService.processMediaJob(job.data);
      console.log(`Post ${job.data.postId} processed and published`);
    }
  },
  { connection, concurrency: 3 }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

console.log("Worker started, waiting for jobs...");
