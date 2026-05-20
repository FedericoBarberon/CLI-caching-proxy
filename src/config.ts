import { exists } from "@std/fs/exists";

const CONFIG_FILE = "./config.json";
const DEFAULT_CONFIG = { ttl: 5 * 60 };

export interface AppConfig {
  ttl?: number | null;
}

let config: AppConfig = { ...DEFAULT_CONFIG };

async function loadConfig(): Promise<void> {
  try {
    if (await exists(CONFIG_FILE)) {
      const content = await Deno.readTextFile(CONFIG_FILE);
      config = JSON.parse(content) as AppConfig;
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
