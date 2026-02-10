import ffmpeg from "fluent-ffmpeg";
import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";
import { readFile, unlink } from "fs/promises";

const MAX_DURATION_SECONDS = 60;

export type VideoVariant = {
  name: string;
  buffer: Buffer;
  contentType: string;
};

export type VideoResult = {
  variants: VideoVariant[];
  thumbnail: Buffer;
};

function getVideoInfo(inputPath: string): Promise<ffmpeg.FfprobeData> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });
}

function transcodeVideo(
  inputPath: string,
  outputPath: string,
  height: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoCodec("libx264")
      .audioCodec("aac")
      .size(`?x${height}`)
      .outputOptions(["-movflags", "+faststart", "-preset", "fast", "-crf", "23"])
      .output(outputPath)
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .run();
  });
}

function extractThumbnail(inputPath: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .screenshots({
        timestamps: ["1"],
        filename: "thumb.png",
        folder: outputPath,
        size: "800x?",
      })
      .on("end", () => resolve())
      .on("error", (err) => reject(err));
  });
}

export async function validateVideo(inputPath: string): Promise<string | null> {
  try {
    const info = await getVideoInfo(inputPath);
    const duration = info.format.duration ?? 0;

    if (duration > MAX_DURATION_SECONDS) {
      return `Video exceeds maximum duration of ${MAX_DURATION_SECONDS} seconds (got ${Math.round(duration)}s)`;
    }

    const videoStream = info.streams.find((s) => s.codec_type === "video");
    if (!videoStream) {
      return "No video stream found in file";
    }

    return null;
  } catch {
    return "Unable to read video file";
  }
}

export async function processVideo(inputPath: string): Promise<VideoResult> {
  const tempDir = tmpdir();
  const jobId = randomUUID();
  const variants: VideoVariant[] = [];

  const resolutions = [
    { name: "480p", height: 480 },
    { name: "720p", height: 720 },
  ];

  for (const res of resolutions) {
    const outputPath = join(tempDir, `${jobId}_${res.name}.mp4`);
    await transcodeVideo(inputPath, outputPath, res.height);
    const buffer = await readFile(outputPath);
    variants.push({
      name: res.name,
      buffer,
      contentType: "video/mp4",
    });
    await unlink(outputPath).catch(() => {});
  }

  // Extract thumbnail
  const thumbDir = join(tempDir, `${jobId}_thumb`);
  const { mkdirSync } = await import("fs");
  mkdirSync(thumbDir, { recursive: true });
  await extractThumbnail(inputPath, thumbDir);
  const thumbnail = await readFile(join(thumbDir, "thumb.png"));
  await unlink(join(thumbDir, "thumb.png")).catch(() => {});

  return { variants, thumbnail };
}
