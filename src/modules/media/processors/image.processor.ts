import sharp from "sharp";

export type ImageVariant = {
  name: string;
  width: number;
  buffer: Buffer;
  format: "webp" | "jpeg" | "png";
  contentType: string;
};

const VARIANTS = [
  { name: "thumbnail", width: 300 },
  { name: "medium", width: 800 },
  { name: "full", width: 2000 },
] as const;

export async function validateImage(buffer: Buffer): Promise<boolean> {
  try {
    const metadata = await sharp(buffer).metadata();
    return !!metadata.width && !!metadata.height;
  } catch {
    return false;
  }
}

export async function processImage(buffer: Buffer): Promise<ImageVariant[]> {
  const metadata = await sharp(buffer).metadata();
  const originalWidth = metadata.width ?? 0;
  const results: ImageVariant[] = [];

  for (const variant of VARIANTS) {
    const targetWidth = Math.min(variant.width, originalWidth);

    const webpBuffer = await sharp(buffer)
      .resize(targetWidth, null, { withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    results.push({
      name: variant.name,
      width: targetWidth,
      buffer: webpBuffer,
      format: "webp",
      contentType: "image/webp",
    });

    // Fallback in original format
    const fallbackFormat = metadata.format === "png" ? "png" : "jpeg";
    const fallbackBuffer = await sharp(buffer)
      .resize(targetWidth, null, { withoutEnlargement: true })
      [fallbackFormat]({ quality: 85 })
      .toBuffer();

    results.push({
      name: `${variant.name}_fallback`,
      width: targetWidth,
      buffer: fallbackBuffer,
      format: fallbackFormat,
      contentType: fallbackFormat === "png" ? "image/png" : "image/jpeg",
    });
  }

  return results;
}
