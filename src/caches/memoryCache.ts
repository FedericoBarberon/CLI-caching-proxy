import { Cache, SetOptions, CacheResult } from "./Cache.d.ts";
import { log, LogLevel } from "../logger.ts";
import { hashRequest } from "../utils/hashRequest.ts";
import { calculateExpiresAt, isExpired } from "../utils/ttl.ts";
import { green, red, yellow } from "@std/fmt/colors";

type MemoryCacheEntry = {
  response: Response,
  expiresAt: number | null,
}

export class MemoryCache implements Cache {
  private cache: Map<string, MemoryCacheEntry>;

  constructor() {
    this.cache = new Map();
  }

  async get(request: RequestInfo | URL): Promise<CacheResult> {
    const hashedRequest = await hashRequest(request);
    const entry = this.cache.get(hashedRequest);

    if (!entry) {
      log(LogLevel.DEBUG, "memory-cache get", hashedRequest, red("MISS"));
      return null;
    }

    if (isExpired(entry.expiresAt)) {
      log(LogLevel.DEBUG, "memory-cache get", hashedRequest, yellow("EXPIRED"));
      log(LogLevel.DEBUG, "memory-cache delete", hashedRequest);
      this.cache.delete(hashedRequest);
      return null;
    }

    log(LogLevel.DEBUG, "memory-cache get", hashedRequest, green("HIT"));
    return {
      response: entry.response,
      expiresAt: entry.expiresAt,
    };
  }

  async set(
    request: RequestInfo | URL,
    response: Response,
    options?: SetOptions,
  ): Promise<void> {
    const hashedRequest = await hashRequest(request);

    let expiresAt = options?.expiresAt;
    if (expiresAt === undefined) {
      expiresAt = calculateExpiresAt(options?.ttlMs);
    }

    this.cache.set(hashedRequest, {
      response: response.clone(),
      expiresAt,
    });

    log(
      LogLevel.DEBUG,
      "memory-cache set",
      hashedRequest,
      "cache size:",
      this.cache.size,
    );
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    const hashedRequest = await hashRequest(request);
    log(LogLevel.DEBUG, "memory-cache delete", hashedRequest);
    return this.cache.delete(hashedRequest);
  }

  static clearAll(): Promise<void> {
    return Promise.resolve();
  }
}

