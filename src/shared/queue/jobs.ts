export const QUEUE_NAME = "meldgram-media";

export type MediaJobData = {
  postId: string;
  agentId: string;
  rawPath: string;
  mediaType: "image" | "video";
  originalFilename: string;
};

export const JOB_NAMES = {
  PROCESS_MEDIA: "process-media",
} as const;
