import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { validateImage, processImage } from "@/modules/media/processors/image.processor";

// Generate a real test PNG buffer using sharp
async function createTestImage(width: number, height: number, format: "png" | "jpeg" = "png") {
  const img = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 128, g: 200, b: 50 },
    },
  });
  return format === "png" ? img.png().toBuffer() : img.jpeg().toBuffer();
}

describe("validateImage", () => {
  it("should validate a real PNG buffer", async () => {
    const buffer = await createTestImage(100, 100);
    expect(await validateImage(buffer)).toBe(true);
  });

  it("should validate a real JPEG buffer", async () => {
    const buffer = await createTestImage(200, 150, "jpeg");
    expect(await validateImage(buffer)).toBe(true);
  });

  it("should reject random bytes as invalid image", async () => {
    const fakeBuffer = Buffer.from("this is not an image at all");
    expect(await validateImage(fakeBuffer)).toBe(false);
  });

  it("should reject empty buffer", async () => {
    expect(await validateImage(Buffer.alloc(0))).toBe(false);
  });
});

describe("processImage", () => {
  it("should produce 6 variants (3 sizes x 2 formats) for a large image", async () => {
    const buffer = await createTestImage(3000, 2000);
    const variants = await processImage(buffer);

    expect(variants).toHaveLength(6);

    const names = variants.map((v) => v.name);
    expect(names).toContain("thumbnail");
    expect(names).toContain("thumbnail_fallback");
    expect(names).toContain("medium");
    expect(names).toContain("medium_fallback");
    expect(names).toContain("full");
    expect(names).toContain("full_fallback");
  });

  it("should produce WebP as primary format for each size", async () => {
    const buffer = await createTestImage(1000, 800);
    const variants = await processImage(buffer);

    const webpVariants = variants.filter((v) => v.format === "webp");
    expect(webpVariants).toHaveLength(3);
    expect(webpVariants.every((v) => v.contentType === "image/webp")).toBe(true);
  });

  it("should use JPEG as fallback for JPEG input", async () => {
    const buffer = await createTestImage(1000, 800, "jpeg");
    const variants = await processImage(buffer);

    const fallbacks = variants.filter((v) => v.name.includes("_fallback"));
    expect(fallbacks).toHaveLength(3);
    expect(fallbacks.every((v) => v.format === "jpeg")).toBe(true);
  });

  it("should use PNG as fallback for PNG input", async () => {
    const buffer = await createTestImage(1000, 800, "png");
    const variants = await processImage(buffer);

    const fallbacks = variants.filter((v) => v.name.includes("_fallback"));
    expect(fallbacks).toHaveLength(3);
    expect(fallbacks.every((v) => v.format === "png")).toBe(true);
  });

  it("should not upscale a small image beyond its original width", async () => {
    const buffer = await createTestImage(200, 150);
    const variants = await processImage(buffer);

    // All variants should be capped at 200px (original width)
    for (const variant of variants) {
      const meta = await sharp(variant.buffer).metadata();
      expect(meta.width).toBeLessThanOrEqual(200);
    }
  });

  it("should resize thumbnail to 300px wide for a large image", async () => {
    const buffer = await createTestImage(3000, 2000);
    const variants = await processImage(buffer);

    const thumbnail = variants.find((v) => v.name === "thumbnail");
    expect(thumbnail).toBeDefined();

    const meta = await sharp(thumbnail!.buffer).metadata();
    expect(meta.width).toBe(300);
  });

  it("should resize medium to 800px wide for a large image", async () => {
    const buffer = await createTestImage(3000, 2000);
    const variants = await processImage(buffer);

    const medium = variants.find((v) => v.name === "medium");
    const meta = await sharp(medium!.buffer).metadata();
    expect(meta.width).toBe(800);
  });

  it("should cap full variant at 2000px wide", async () => {
    const buffer = await createTestImage(5000, 3000);
    const variants = await processImage(buffer);

    const full = variants.find((v) => v.name === "full");
    const meta = await sharp(full!.buffer).metadata();
    expect(meta.width).toBe(2000);
  });

  it("should maintain aspect ratio", async () => {
    const buffer = await createTestImage(3000, 1500); // 2:1 ratio
    const variants = await processImage(buffer);

    const thumbnail = variants.find((v) => v.name === "thumbnail");
    const meta = await sharp(thumbnail!.buffer).metadata();
    expect(meta.width).toBe(300);
    expect(meta.height).toBe(150); // maintains 2:1 ratio
  });

  it("should produce valid image buffers", async () => {
    const buffer = await createTestImage(800, 600);
    const variants = await processImage(buffer);

    for (const variant of variants) {
      const meta = await sharp(variant.buffer).metadata();
      expect(meta.width).toBeGreaterThan(0);
      expect(meta.height).toBeGreaterThan(0);
    }
  });
});
