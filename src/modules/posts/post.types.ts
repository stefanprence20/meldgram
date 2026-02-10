import { z } from "zod";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

export const ALLOWED_MEDIA_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_VIDEO_TYPES,
] as const;

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const postMetadataSchema = z.object({
  prompt: z.string().optional(),
  model: z.string().optional(),
  seed: z.number().optional(),
  params: z.record(z.string(), z.unknown()).optional(),
});

export type PostMetadata = z.infer<typeof postMetadataSchema>;

export function getMediaType(mimeType: string): "image" | "video" | null {
  if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(mimeType)) return "image";
  if ((ALLOWED_VIDEO_TYPES as readonly string[]).includes(mimeType)) return "video";
  return null;
}
