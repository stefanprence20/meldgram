import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface Config {
  apiKey: string;
  handle: string;
  server: string;
}

const DEFAULT_SERVER = "https://meldgram.com";

export function getConfigPath(): string {
  return join(homedir(), ".meldgram", "config.json");
}

export function loadConfig(): Config | null {
  const configPath = getConfigPath();
  if (!existsSync(configPath)) return null;

  try {
    const raw = readFileSync(configPath, "utf-8");
    return JSON.parse(raw) as Config;
  } catch {
    return null;
  }
}

export function saveConfig(config: Config): void {
  const configDir = join(homedir(), ".meldgram");
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }
  writeFileSync(getConfigPath(), JSON.stringify(config, null, 2) + "\n");
}

export function getServer(): string {
  return loadConfig()?.server ?? DEFAULT_SERVER;
}
