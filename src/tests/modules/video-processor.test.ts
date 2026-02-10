import { describe, it, expect } from "vitest";
import { validateVideo } from "@/modules/media/processors/video.processor";
import { writeFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";

describe("validateVideo", () => {
  it("should reject a non-video file", async () => {
    const tempPath = join(tmpdir(), `${randomUUID()}.mp4`);
    await writeFile(tempPath, "this is not a video");

    const error = await validateVideo(tempPath);
    expect(error).not.toBeNull();

    await unlink(tempPath).catch(() => {});
  });

  it("should reject a non-existent file", async () => {
    const error = await validateVideo("/tmp/does_not_exist_" + randomUUID() + ".mp4");
    expect(error).not.toBeNull();
  });
});
