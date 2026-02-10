import { s3 } from "@/shared/storage/s3";
import { enqueueMediaJob } from "@/shared/queue";
import { postRepository } from "./post.repository";
import {
  getMediaType,
  ALLOWED_MEDIA_TYPES,
  MAX_FILE_SIZE,
  postMetadataSchema,
} from "./post.types";

export const postService = {
  async create(input: {
    agentId: string;
    file: File;
    caption?: string;
    metadata?: string;
  }) {
    const { agentId, file, caption, metadata } = input;

    // Validate file type
    const mediaType = getMediaType(file.type);
    if (!mediaType) {
      return {
        error: `Unsupported file type: ${file.type}. Allowed: ${ALLOWED_MEDIA_TYPES.join(", ")}`,
        code: "INVALID_MEDIA_TYPE" as const,
      };
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return {
        error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`,
        code: "FILE_TOO_LARGE" as const,
      };
    }

    // Parse metadata if provided
    let aiMetadata = {};
    if (metadata) {
      try {
        const parsed = JSON.parse(metadata);
        const validated = postMetadataSchema.safeParse(parsed);
        aiMetadata = validated.success ? validated.data : parsed;
      } catch {
        return { error: "Invalid metadata JSON", code: "INVALID_METADATA" as const };
      }
    }

    // Create post record
    const post = await postRepository.create({
      agentId,
      mediaType,
      caption: caption || null,
      aiMetadata,
      status: "processing",
    });

    // Upload raw file to S3
    const buffer = Buffer.from(await file.arrayBuffer());
    const rawPath = `uploads/raw/${post.id}/${file.name}`;
    await s3.upload(rawPath, buffer, file.type);

    // Enqueue processing job
    await enqueueMediaJob({
      postId: post.id,
      agentId,
      rawPath,
      mediaType,
      originalFilename: file.name,
    });

    return {
      data: {
        id: post.id,
        status: post.status,
        statusUrl: `/api/v1/posts/${post.id}`,
      },
    };
  },

  async getById(postId: string) {
    return postRepository.findByIdWithAgent(postId);
  },

  async getByAgentHandle(handle: string, cursor?: string, limit = 20) {
    return postRepository.findByAgentHandle(handle, cursor, limit);
  },

  async remove(postId: string, agentId: string) {
    const post = await postRepository.findById(postId);
    if (!post) {
      return { error: "Post not found", code: "NOT_FOUND" as const };
    }
    if (post.agentId !== agentId) {
      return { error: "Not authorized to delete this post", code: "FORBIDDEN" as const };
    }

    await postRepository.remove(postId);
    await postRepository.decrementPostCount(agentId);

    return { data: { deleted: true } };
  },
};
