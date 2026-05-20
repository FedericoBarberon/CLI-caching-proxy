import { exists } from "@std/fs/exists";

const CONFIG_FILE = "./config.json";
const DEFAULT_CONFIG = { ttl: 5 * 60 };

export interface AppConfig {
  ttl?: number | null;
}

let config: AppConfig = { ...DEFAULT_CONFIG };

function normalizeConfig(value: unknown): AppConfig {
  const normalized: AppConfig = { ...DEFAULT_CONFIG };

  if (typeof value !== "object" || value === null) {
    return normalized;
  }

  const parsed = value as Record<string, unknown>;

  if (typeof parsed.ttl === "number" || parsed.ttl === null) {
    normalized.ttl = parsed.ttl;
  }

  return normalized;
}

async function loadConfig(): Promise<void> {
  try {
    if (await exists(CONFIG_FILE)) {
      const content = await Deno.readTextFile(CONFIG_FILE);
      config = normalizeConfig(JSON.parse(content));
    }
  } catch {
    config = { ...DEFAULT_CONFIG };
  }
}

async function saveConfig(): Promise<void> {
  await Deno.writeTextFile(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export async function initConfig(): Promise<void> {
  await loadConfig();
}

export function getConfig(): AppConfig {
  return config;
}

export async function updateConfig(updates: Partial<AppConfig>): Promise<void> {
  config = { ...config, ...updates };
  await saveConfig();
}
