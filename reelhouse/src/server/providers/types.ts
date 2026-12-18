import type { PlaybackSource, StreamKind } from "@/lib/types";

/** A subtitle file as written in a manifest. Providers turn `file`/`url` into a fetchable URL. */
export interface SubtitleRef {
  lang: string;
  label: string;
  file?: string;
  url?: string;
}

/** A playback source as written in a content manifest. `provider` picks the adapter. */
export interface SourceRef {
  provider: string;
  durationSec?: number;
  subtitles?: SubtitleRef[];
  [key: string]: unknown;
}

export interface SourceContext {
  titleId: string;
  /** 0 for films, the episode number for series. */
  episode: number;
  index: number;
}

export interface AvailabilityResult {
  ok: boolean;
  status?: number;
  detail?: string;
}

/**
 * A playback provider: an authorised place video comes from. Adding a new one
 * means writing an adapter like this and registering it in ./index.ts; titles
 * then point at it from content manifests with `{ "provider": "<id>", ... }`.
 */
export interface PlaybackProvider {
  id: string;
  name: string;
  website: string;
  /** What makes its content legal to stream, shown on the providers page. */
  rights: string;
  /** Environment variables it needs (kept server-side). Empty when none. */
  env: string[];
  /** Validate a manifest entry. Return an error message, or null when fine. */
  validate(ref: SourceRef): string | null;
  /** Turn a manifest entry into something the player can use. Must not touch the network. */
  resolve(ref: SourceRef, ctx: SourceContext): Omit<PlaybackSource, "id" | "subtitles">;
  /** Absolute URL of subtitle track `i`, fetched server-side by /api/subtitles. */
  subtitleUrl(ref: SourceRef, i: number): string | undefined;
  /** Check the source is reachable right now. */
  check(source: PlaybackSource): Promise<AvailabilityResult>;
}

export function sourceId(ctx: SourceContext): string {
  return `${ctx.titleId}:${ctx.episode}:${ctx.index}`;
}

export function parseSourceId(id: string): SourceContext | null {
  const m = /^([a-z0-9-]+):(\d+):(\d+)$/.exec(id);
  return m ? { titleId: m[1], episode: Number(m[2]), index: Number(m[3]) } : null;
}

export const STREAM_KINDS: readonly StreamKind[] = ["hls", "dash", "mp4"];

/** Fetch with a timeout, following redirects. Never throws. */
export async function probe(url: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<Response | Error> {
  try {
    return await fetch(url, {
      redirect: "follow",
      cache: "no-store",
      ...init,
      headers: { "User-Agent": "Reelhouse/1.0 (availability check)", ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}
