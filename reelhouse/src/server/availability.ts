import type { PlaybackSource, Title } from "@/lib/types";
import { db } from "./db";
import { getPlaybackProvider } from "./providers";

/** How long a check result is trusted before checking again. */
const TTL_MS = 6 * 3600_000;

export interface SourceStatus {
  sourceId: string;
  provider: string;
  ok: boolean;
  status?: number;
  detail?: string;
  checkedAt: number;
}

function allSources(t: Title): PlaybackSource[] {
  return [...t.sources, ...(t.episodes ?? []).flatMap((e) => e.sources)];
}

export async function checkSource(titleId: string, source: PlaybackSource, { force = false } = {}): Promise<SourceStatus> {
  const cached = db().prepare("SELECT ok, status, detail, checked_at FROM availability WHERE source_id = ?").get(source.id) as
    | { ok: number; status: number | null; detail: string | null; checked_at: number }
    | undefined;
  if (cached && !force && Date.now() - cached.checked_at < TTL_MS) {
    return { sourceId: source.id, provider: source.provider, ok: cached.ok === 1, status: cached.status ?? undefined, detail: cached.detail ?? undefined, checkedAt: cached.checked_at };
  }
  const provider = getPlaybackProvider(source.provider);
  const result = provider ? await provider.check(source) : { ok: false, detail: "unknown provider" };
  const checkedAt = Date.now();
  db()
    .prepare(
      `INSERT INTO availability (source_id, title_id, ok, status, detail, checked_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(source_id) DO UPDATE SET ok = excluded.ok, status = excluded.status, detail = excluded.detail, checked_at = excluded.checked_at`,
    )
    .run(source.id, titleId, result.ok ? 1 : 0, result.status ?? null, result.detail ?? null, checkedAt);
  return { sourceId: source.id, provider: source.provider, ...result, checkedAt };
}

/**
 * Check a title's sources. Films check every source; series check the first
 * source of each episode (in parallel, a few at a time).
 */
export async function checkTitle(t: Title, opts: { force?: boolean } = {}): Promise<SourceStatus[]> {
  const sources = t.type === "series" ? (t.episodes ?? []).map((e) => e.sources[0]).filter(Boolean) : allSources(t);
  const out: SourceStatus[] = [];
  for (let i = 0; i < sources.length; i += 4) {
    out.push(...(await Promise.all(sources.slice(i, i + 4).map((s) => checkSource(t.id, s, opts)))));
  }
  return out;
}
