export type Metadata = {
  headers?: HeadersInit;
  status?: number;
  statusText?: string;
  expiresAt?: number | null;
};

export function parseMetadata(rawMetadata: string): Metadata {
  return JSON.parse(rawMetadata) as Metadata;
}

export function serializeMetadata(response: Response, expiresAt?: number | null): string {
  const metadata: Metadata = {
    headers: Object.fromEntries(response.headers),
    status: response.status,
    statusText: response.statusText,
    expiresAt
  };

  return JSON.stringify(metadata);
}
