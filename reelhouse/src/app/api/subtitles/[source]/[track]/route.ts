import { getManifestTitle } from "@/server/catalog";
import { getPlaybackProvider } from "@/server/providers";
import { parseSourceId } from "@/server/providers/types";

/**
 * Subtitles for a source, fetched from the provider and served same-origin as
 * WebVTT (browsers need CORS for <track>, and many hosts publish SRT). Only
 * tracks listed in a manifest can be fetched, so this is not an open proxy.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/subtitles/[source]/[track]">) {
  const { source, track } = await params;
  const ctx = parseSourceId(decodeURIComponent(source));
  const i = Number(track);
  if (!ctx || !Number.isInteger(i) || i < 0) return new Response("Not found", { status: 404 });
  const m = getManifestTitle(ctx.titleId);
  const refs = ctx.episode === 0 ? m?.sources : m?.episodes?.find((e) => e.number === ctx.episode)?.sources;
  const ref = refs?.[ctx.index];
  const url = ref && getPlaybackProvider(ref.provider)?.subtitleUrl(ref, i);
  if (!url) return new Response("Not found", { status: 404 });
  const vtt = await fetchVtt(url);
  if (vtt === null) return new Response("Subtitles unavailable", { status: 502 });
  return new Response(vtt, { headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}

async function fetchVtt(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const text = (await res.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    return text.startsWith("WEBVTT") ? text : srtToVtt(text);
  } catch {
    return null;
  }
}

/** SRT and WebVTT differ mainly in the header and the decimal comma. */
function srtToVtt(srt: string): string {
  const body = srt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body.trim()}\n`;
}
