import { FsCache, MemoryCache } from "./caches/index.ts";
import type { CacheClass } from "./caches/index.ts";
import { parseArgs } from "@std/cli/parse-args";
import { createHandler } from "./handler.ts";
import { log, LogLevel, setCurrentLevel } from "./logger.ts";
import { SetOptions } from "./caches/Cache.d.ts";
import { initConfig, updateConfig } from "./config.ts";

const caches: CacheClass[] = [MemoryCache, FsCache];

const flags = parseArgs(Deno.args, {
  string: ["port", "origin", "ttl", "ttl-default"],
  boolean: ["clear-cache", "debug"],
  alias: {
    port: "p",
    origin: "o",
  },
  default: { port: 3000 },
});

await initConfig();

if (flags.debug) {
  setCurrentLevel(LogLevel.DEBUG);
  log(LogLevel.DEBUG, "Debug mode enabled");
}

if (flags["ttl-default"]) {
  const value = flags["ttl-default"] as string;

  if (value === "never") {
    await updateConfig({ ttl: null });
    log(LogLevel.INFO, "Updated default TTL to never expire");
    Deno.exit(0);
  }

  const ttlDefaultSeconds = Number(value);
  if (Number.isFinite(ttlDefaultSeconds) && ttlDefaultSeconds >= 0) {
    await updateConfig({ ttl: ttlDefaultSeconds });
    log(LogLevel.INFO, `Updated default TTL to ${ttlDefaultSeconds}s`);
    Deno.exit(0);
  } else {
    console.log(
      "Invalid --ttl-default value. Use a non-negative number (seconds) or 'never'",
    );
    Deno.exit(1);
  }
}

if (flags["clear-cache"]) {
  await Promise.all(caches.map((cache) => cache.clearAll()));
  log(LogLevel.INFO, "Cache successfully cleared");
  Deno.exit(0);
}

if (!flags.origin) {
  console.log(
    "origin arg not provided, use '--origin=' to provide a origin url",
  );
  Deno.exit(1);
}

const port = Number(flags.port);

if (isNaN(port)) {
  console.log("Invalid port number");
  Deno.exit(1);
}

const setOptions: SetOptions = {};

if (flags.ttl !== undefined) {
  const ttlValue = flags.ttl as string;

  if (ttlValue === "never") {
    setOptions.ttlMs = null;
  } else {
    const ttlSeconds = Number(ttlValue);

    if (!isNaN(ttlSeconds)) {
      setOptions.ttlMs = ttlSeconds * 1000;
    } else {
      console.log("Invalid --ttl value. Use a number (seconds) or 'never'");
      Deno.exit(1);
    }
  }
}

const baseURL = new URL(flags.origin);

const cachesInstances = caches.map((Cache) => new Cache());
Deno.serve({
  port,
  onListen: ({ port, hostname }) => {
    log(LogLevel.INFO, "Server started on", `${hostname}:${port}`);
  },
}, createHandler(baseURL, cachesInstances, setOptions));
