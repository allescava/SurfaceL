import type { AltRequest, Alternatives, ImproveRequest, ImproveResponse } from "../types";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const r = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const j: unknown = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) {
    const msg = (j as { error?: string } | null)?.error || `HTTP ${r.status}`;
    throw new ApiError(msg, r.status);
  }
  return j as T;
}

export const improveText = (req: ImproveRequest, signal?: AbortSignal) => post<ImproveResponse>("/api/improve", req, signal);
export const fetchAlternatives = (req: AltRequest, signal?: AbortSignal) => post<Alternatives>("/api/alternatives", req, signal);

export const isAbort = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";
export const errMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
export const errStatus = (e: unknown): number => (e instanceof ApiError ? e.status : 0);
