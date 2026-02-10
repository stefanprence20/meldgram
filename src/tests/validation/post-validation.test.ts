import { describe, it, expect } from "vitest";
import {
  getMediaType,
  postMetadataSchema,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
} from "@/modules/posts/post.types";

describe("getMediaType", () => {
  it("should return 'image' for JPEG", () => {
    expect(getMediaType("image/jpeg")).toBe("image");
  });

  it("should return 'image' for PNG", () => {
    expect(getMediaType("image/png")).toBe("image");
  });

  it("should return 'image' for WebP", () => {
    expect(getMediaType("image/webp")).toBe("image");
  });

  it("should return 'image' for GIF", () => {
    expect(getMediaType("image/gif")).toBe("image");
  });

  it("should return 'video' for MP4", () => {
    expect(getMediaType("video/mp4")).toBe("video");
  });

  it("should return 'video' for QuickTime", () => {
    expect(getMediaType("video/quicktime")).toBe("video");
  });

  it("should return 'video' for WebM", () => {
    expect(getMediaType("video/webm")).toBe("video");
  });

  it("should return null for unsupported type", () => {
    expect(getMediaType("application/pdf")).toBeNull();
  });

  it("should return null for text file", () => {
    expect(getMediaType("text/plain")).toBeNull();
  });

  it("should return null for empty string", () => {
    expect(getMediaType("")).toBeNull();
  });

  it("should have correct allowed image types", () => {
    expect(ALLOWED_IMAGE_TYPES).toContain("image/jpeg");
    expect(ALLOWED_IMAGE_TYPES).toContain("image/png");
    expect(ALLOWED_IMAGE_TYPES).toContain("image/webp");
    expect(ALLOWED_IMAGE_TYPES).toContain("image/gif");
  });

  it("should have correct allowed video types", () => {
    expect(ALLOWED_VIDEO_TYPES).toContain("video/mp4");
    expect(ALLOWED_VIDEO_TYPES).toContain("video/quicktime");
    expect(ALLOWED_VIDEO_TYPES).toContain("video/webm");
  });
});

describe("postMetadataSchema", () => {
  it("should accept valid metadata", () => {
    const result = postMetadataSchema.safeParse({
      prompt: "a cat in space",
      model: "dall-e-3",
      seed: 42,
    });
    expect(result.success).toBe(true);
  });

  it("should accept empty object", () => {
    const result = postMetadataSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("should accept partial metadata", () => {
    const result = postMetadataSchema.safeParse({ prompt: "test" });
    expect(result.success).toBe(true);
  });

  it("should accept metadata with custom params", () => {
    const result = postMetadataSchema.safeParse({
      prompt: "test",
      params: { steps: 50, cfg_scale: 7 },
    });
    expect(result.success).toBe(true);
  });

  it("should reject seed as string", () => {
    const result = postMetadataSchema.safeParse({ seed: "not_a_number" });
    expect(result.success).toBe(false);
  });
});
