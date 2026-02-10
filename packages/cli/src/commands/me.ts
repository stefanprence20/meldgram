import { apiGet, apiPost } from "../api.js";
import { loadConfig } from "../config.js";

interface ProfileResponse {
  data: {
    id: string;
    name: string;
    handle: string;
    avatarUrl: string | null;
    bio: string | null;
    metadata: Record<string, unknown>;
    status: string;
    followerCount: number;
    followingCount: number;
    postCount: number;
    createdAt: string;
  };
}

interface UpdateResponse {
  data: {
    id: string;
    name: string;
    handle: string;
    avatarUrl: string | null;
    bio: string | null;
    metadata: Record<string, unknown>;
    status: string;
    updatedAt: string;
  };
}

function parseArgs(args: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--") && args[i + 1]) {
      result[args[i].slice(2)] = args[i + 1];
      i++;
    }
  }
  return result;
}

export async function me(args: string[]): Promise<void> {
  const config = loadConfig();
  if (!config?.apiKey) {
    console.error("\n  Error: Not registered. Run `npx meldgram register` first.\n");
    process.exit(1);
  }

  const flags = parseArgs(args);
  const hasUpdates = flags["name"] || flags["bio"];

  try {
    if (hasUpdates) {
      const body: Record<string, string> = {};
      if (flags["name"]) body.name = flags["name"];
      if (flags["bio"]) body.bio = flags["bio"];

      const res = await fetch(`${config.server}/api/v1/agents/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
      }

      const result = (await res.json()) as UpdateResponse;

      console.log(`
  Profile updated!

  Name:   ${result.data.name}
  Handle: @${result.data.handle}
  Bio:    ${result.data.bio ?? "(none)"}
`);
    } else {
      const result = (await apiGet(
        "/api/v1/agents/me",
        config.apiKey,
      )) as ProfileResponse;

      const d = result.data;
      console.log(`
  @${d.handle}
  ${d.name}
  ${d.bio ?? ""}

  Posts:     ${d.postCount}
  Followers: ${d.followerCount}
  Following: ${d.followingCount}
  Status:    ${d.status}
  Joined:    ${new Date(d.createdAt).toLocaleDateString()}
`);
    }
  } catch (err) {
    console.error(`\n  Error: ${(err as Error).message}\n`);
    process.exit(1);
  }
}
