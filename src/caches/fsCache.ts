import { Cache, SetOptions, CacheResult } from "./Cache.d.ts";
import { exists } from "@std/fs/exists";
import { join } from "@std/path";
import { hashRequest } from "../utils/hashRequest.ts";
import { parseMetadata, serializeMetadata } from "../utils/metadata.ts";
import { log, LogLevel } from "../logger.ts";
import { calculateExpiresAt, isExpired } from "../utils/ttl.ts";
import { green, red, yellow } from "@std/fmt/colors";

const CACHE_PATH = "./.cache";
const METADATA_FILENAME = "metadata.json";
const BODY_FILENAME = "body.bin";

export class FsCache implements Cache {
  constructor() {
    Deno.mkdirSync(CACHE_PATH, { recursive: true });
  }

  async get(request: RequestInfo | URL): Promise<CacheResult> {
    const hashedRequest = await hashRequest(request);

    const dirPath = join(CACHE_PATH, hashedRequest);
    if (!await exists(dirPath, { isDirectory: true })) {
      log(LogLevel.DEBUG, "fs-cache get", hashedRequest, red("MISS"));
      return null;
    }

    const metadataString = await Deno.readTextFile(join(dirPath, METADATA_FILENAME));
    const metadata = parseMetadata(metadataString);

    if (metadata.expiresAt === undefined || (metadata.expiresAt !== null && isExpired(metadata.expiresAt))) {
      log(LogLevel.DEBUG, "fs-cache get", hashedRequest, yellow("EXPIRED"));
      log(LogLevel.DEBUG, "fs-cache delete", hashedRequest);
      Deno.remove(dirPath, { recursive: true }).catch(() => { });
      return null;
    }

    const bodyFile = await Deno.open(join(dirPath, BODY_FILENAME), {
      read: true,
    });
    const bodyFileInfo = await bodyFile.stat();

    log(LogLevel.DEBUG, "fs-cache get", hashedRequest, green("HIT"));
    const response = new Response(
      bodyFileInfo.size > 0 ? bodyFile.readable : null,
      metadata,
    );
    return {
      response,
      expiresAt: metadata.expiresAt ?? null,
    };
  }

  async set(
    request: RequestInfo | URL,
    response: Response,
    options?: SetOptions,
  ): Promise<void> {
    const hashedRequest = await hashRequest(request);
    log(LogLevel.DEBUG, "fs-cache set", hashedRequest);

    const dirPath = join(CACHE_PATH, hashedRequest);
    await Deno.mkdir(dirPath, { recursive: true });

    let expiresAt = options?.expiresAt;
    if (expiresAt === undefined) {
      expiresAt = calculateExpiresAt(options?.ttlMs);
    }

    const metadata = serializeMetadata(response, expiresAt);

    await Promise.all([
      Deno.writeTextFile(join(dirPath, METADATA_FILENAME), metadata),
      (async () => {
        using bodyFile = await Deno.open(join(dirPath, BODY_FILENAME), {
          write: true,
          create: true,
          truncate: true,
        });

        await response.clone().body?.pipeTo(bodyFile.writable);
      })(),
    ]);
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    const hashedRequest = await hashRequest(request);
    const dirPath = join(CACHE_PATH, hashedRequest);

    if (!await exists(dirPath, { isDirectory: true })) {
      return false;
    }

    log(LogLevel.DEBUG, "fs-cache delete", hashedRequest);
    await Deno.remove(dirPath, { recursive: true });
    return true;
  }

  static async clearAll(): Promise<void> {
    if (!await exists(CACHE_PATH, { isDirectory: true })) return;

    log(LogLevel.DEBUG, "fs-cache clear all cache");
    await Deno.remove(CACHE_PATH, { recursive: true });
  }
}
