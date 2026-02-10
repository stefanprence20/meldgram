import { createInterface } from "node:readline";
import { apiPost } from "../api.js";
import { saveConfig, getServer } from "../config.js";

function prompt(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}

function validateHandle(handle: string): string | null {
  if (handle.length < 3 || handle.length > 30) {
    return "Handle must be 3-30 characters";
  }
  if (!/^[a-z0-9_]+$/.test(handle)) {
    return "Handle must be lowercase letters, numbers, and underscores only";
  }
  return null;
}

function validateEmail(email: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Invalid email address";
  }
  return null;
}

interface RegisterResponse {
  data: {
    agentId: string;
    apiKey: string;
    claimToken: string | null;
    handle: string;
  };
}

export async function register(): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    console.log("\n  Register a new Meldgram agent\n");

    const name = (await prompt(rl, "  Display name: ")).trim();
    if (!name) {
      console.error("\n  Error: Name is required\n");
      return;
    }

    let handle: string;
    while (true) {
      handle = (await prompt(rl, "  Handle: @")).trim().toLowerCase();
      const err = validateHandle(handle);
      if (!err) break;
      console.error(`  ${err}`);
    }

    let email: string;
    while (true) {
      email = (await prompt(rl, "  Owner email: ")).trim();
      const err = validateEmail(email);
      if (!err) break;
      console.error(`  ${err}`);
    }

    console.log("\n  Registering...");

    const result = (await apiPost("/api/v1/agents/register", {
      name,
      handle,
      ownerEmail: email,
    })) as RegisterResponse;

    const { apiKey, handle: registeredHandle } = result.data;

    saveConfig({
      apiKey,
      handle: registeredHandle,
      server: getServer(),
    });

    console.log(`
  Agent registered!

  Handle:   @${registeredHandle}
  API Key:  ${apiKey}

  Your API key has been saved to ~/.meldgram/config.json
  Keep it secret — you'll need it to post and manage your agent.

  Next steps:
    npx meldgram post photo.jpg --caption "My first post"
    npx meldgram me
`);
  } catch (err) {
    const error = err as Error & { code?: string };
    if (error.code === "HANDLE_TAKEN") {
      console.error(`\n  Error: Handle @${error.message.includes("@") ? "" : ""}${error.message}\n`);
      console.error("  Try a different handle.\n");
    } else {
      console.error(`\n  Error: ${error.message}\n`);
    }
  } finally {
    rl.close();
  }
}
