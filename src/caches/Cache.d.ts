export interface CacheClass {
  new(): Cache;
  clearAll(): Promise<void>;
}

export type CacheResult = {
  response: Response;
  expiresAt: number | null;
} | null;

export interface Cache {
  get(request: RequestInfo | URL): Promise<CacheResult>;
  set(
    request: RequestInfo | URL,
    value: Response,
    options?: SetOptions,
  ): Promise<void>;
  delete(request: RequestInfo | URL): Promise<boolean>;
}

export interface SetOptions {
  ttlMs?: number | null;
  expiresAt?: number | null;
}
