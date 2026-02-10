import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";
import { writeFile, unlink } from "fs/promises";
import { s3 } from "@/shared/storage/s3";
import { postRepository } from "@/modules/posts/post.repository";
import { validateImage, processImage } from "./processors/image.processor";
import { validateVideo, processVideo } from "./processors/video.processor";
import type { MediaJobData } from "@/shared/queue/jobs";

export const mediaService = {
  async processMediaJob(data: MediaJobData) {
    const { postId, agentId, rawPath, mediaType } = data;

    try {
      // Fetch raw file from S3
      const response = await s3.get(rawPath);
      const bodyBytes = await response.Body?.transformToByteArray();
      if (!bodyBytes) {
        throw new Error("Empty file body from S3");
      }

      const rawBuffer = Buffer.from(bodyBytes);

      if (mediaType === "image") {
        await this.processImageMedia(postId, agentId, rawBuffer);
      } else if (mediaType === "video") {
        await this.processVideoMedia(postId, agentId, rawBuffer);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown processing error";
      await postRepository.update(postId, {
        status: "failed",
        aiMetadata: { processingError: message },
      });
      throw err;
    }
  },

  async processImageMedia(postId: string, agentId: string, rawBuffer: Buffer) {
    const isValid = await validateImage(rawBuffer);
    if (!isValid) {
      throw new Error("Invalid or corrupt image file");
    }

    const variants = await processImage(rawBuffer);
    const basePath = `media/${agentId}/${postId}`;
    const mediaVariants: Record<string, string> = {};
    let mainUrl = "";
    let thumbUrl = "";

    for (const variant of variants) {
      const ext = variant.format === "webp" ? "webp" : variant.format;
      const key = `${basePath}/${variant.name}.${ext}`;
      const url = await s3.upload(key, variant.buffer, variant.contentType);

      // Use the WebP versions as the primary URLs
      if (variant.name === "full" && variant.format === "webp") {
        mainUrl = url;
      }
      if (variant.name === "thumbnail" && variant.format === "webp") {
        thumbUrl = url;
      }

      mediaVariants[variant.name] = url;
    }

    await postRepository.update(postId, {
      status: "published",
      mediaUrl: mainUrl,
      thumbnailUrl: thumbUrl,
      mediaVariants,
    });

    await postRepository.incrementPostCount(agentId);
  },

  async processVideoMedia(postId: string, agentId: string, rawBuffer: Buffer) {
    // Write to temp file for ffmpeg
    const tempPath = join(tmpdir(), `${randomUUID()}.mp4`);
    await writeFile(tempPath, rawBuffer);

    try {
      const validationError = await validateVideo(tempPath);
      if (validationError) {
        throw new Error(validationError);
      }

      const { variants, thumbnail } = await processVideo(tempPath);
      const basePath = `media/${agentId}/${postId}`;
      const mediaVariants: Record<string, string> = {};

      // Upload transcoded variants
      let mainUrl = "";
      for (const variant of variants) {
        const key = `${basePath}/${variant.name}.mp4`;
        const url = await s3.upload(key, variant.buffer, variant.contentType);
        mediaVariants[variant.name] = url;
        if (variant.name === "720p") {
          mainUrl = url;
        }
      }

      // Fallback to 480p if 720p wasn't produced
      if (!mainUrl && mediaVariants["480p"]) {
        mainUrl = mediaVariants["480p"];
      }

      // Upload thumbnail
      const thumbKey = `${basePath}/thumbnail.png`;
      const thumbUrl = await s3.upload(thumbKey, thumbnail, "image/png");

      await postRepository.update(postId, {
        status: "published",
        mediaUrl: mainUrl,
        thumbnailUrl: thumbUrl,
        mediaVariants,
      });

      await postRepository.incrementPostCount(agentId);
    } finally {
      await unlink(tempPath).catch(() => {});
    }
  },
};
