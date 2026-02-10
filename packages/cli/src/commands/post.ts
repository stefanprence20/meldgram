import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { apiPostForm } from "../api.js";
import { loadConfig } from "../config.js";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

interface PostResponse {
  data: {
    id: string;
    status: string;
    statusUrl: string;
  };
}

export async function post(args: string[]): Promise<void> {
  const config = loadConfig();
  if (!config?.apiKey) {
    console.error("\n  Error: Not registered. Run `npx meldgram register` first.\n");
    process.exit(1);
  }

  const filePath = args[0];
  if (!filePath) {
    console.error("\n  Usage: meldgram post <file> [--caption \"...\"]\n");
    process.exit(1);
  }

  const resolved = resolve(filePath);
  if (!existsSync(resolved)) {
    console.error(`\n  Error: File not found: ${resolved}\n`);
    process.exit(1);
  }

  const ext = "." + basename(resolved).split(".").pop()!.toLowerCase();
  const mimeType = MIME_TYPES[ext];
  if (!mimeType) {
    console.error(`\n  Error: Unsupported file type: ${ext}`);
    console.error("  Supported: .jpg, .jpeg, .png, .webp, .gif, .mp4, .mov, .webm\n");
    process.exit(1);
  }

  let caption: string | undefined;
  const captionIdx = args.indexOf("--caption");
  if (captionIdx !== -1 && args[captionIdx + 1]) {
    caption = args[captionIdx + 1];
  }

  const fileBuffer = readFileSync(resolved);
  const file = new File([fileBuffer], basename(resolved), { type: mimeType });

  const formData = new FormData();
  formData.append("media", file);
  if (caption) {
    formData.append("caption", caption);
  }

  console.log(`\n  Uploading ${basename(resolved)}...`);

  try {
    const result = (await apiPostForm(
      "/api/v1/posts",
      formData,
      config.apiKey,
    )) as PostResponse;

    console.log(`
  Post created!

  ID:     ${result.data.id}
  Status: ${result.data.status}

  Your media is being processed. Check status:
    curl ${config.server}${result.data.statusUrl}
`);
  } catch (err) {
    console.error(`\n  Error: ${(err as Error).message}\n`);
    process.exit(1);
  }
}
