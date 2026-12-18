import type { StreamKind } from "@/lib/types";
import { probe, STREAM_KINDS, type PlaybackProvider, type SourceRef } from "./types";

/**
 * Direct streams: an HLS (.m3u8), DASH (.mpd) or MP4 URL published by a host
 * that is authorised to distribute it, e.g. a rights holder's CDN or a
 * distributor's unprotected stream. DRM-protected streams are out of scope:
 * they need a licence server and a deal with the distributor.
 *
 * Manifest entry: { "provider": "direct", "kind": "hls", "url": "https://.../main.m3u8",
 *   "host": "Mux (HLS test stream)", "durationSec": 734 }
 */

function str(ref: SourceRef, key: string): string {
  const v = ref[key];
  return typeof v === "string" ? v : "";
}

export const direct: PlaybackProvider = {
  id: "direct",
  name: "Direct stream",
  website: "",
  rights:
    "Used only for streams published by their rights holder or an authorised host. The manifest names the host, and the title's licence says why it can be shown.",
  env: [],

  validate(ref) {
    if (!STREAM_KINDS.includes(str(ref, "kind") as StreamKind)) return `kind must be one of ${STREAM_KINDS.join(", ")}`;
    try {
      const u = new URL(str(ref, "url"));
      if (u.protocol !== "https:") return "url must use https";
    } catch {
      return "needs a valid url";
    }
    return null;
  },

  resolve(ref) {
    const url = str(ref, "url");
    return {
      provider: "direct",
      providerName: str(ref, "host") || new URL(url).hostname,
      kind: str(ref, "kind") as StreamKind,
      src: url,
      durationSec: ref.durationSec ?? 0,
      pageUrl: url,
      host: str(ref, "host") || new URL(url).hostname,
    };
  },

  subtitleUrl(ref, i) {
    return ref.subtitles?.[i]?.url;
  },

  async check(source) {
    // Manifests are small: fetch them and check they look right. MP4s get a range request.
    const res = await probe(source.src, source.kind === "mp4" ? { headers: { Range: "bytes=0-0" } } : {});
    if (res instanceof Error) return { ok: false, detail: res.message };
    if (!res.ok) {
      await res.body?.cancel();
      return { ok: false, status: res.status, detail: `HTTP ${res.status}` };
    }
    if (source.kind === "mp4") {
      await res.body?.cancel();
      return { ok: true, status: res.status, detail: res.headers.get("content-type") ?? "" };
    }
    const text = (await res.text()).slice(0, 4000);
    const ok = source.kind === "hls" ? text.startsWith("#EXTM3U") : /<MPD[\s>]/.test(text);
    const encrypted = /#EXT-X-(SESSION-)?KEY:METHOD=(SAMPLE-AES|AES-128)|cenc:default_KID|ContentProtection/.test(text);
    if (encrypted) return { ok: false, status: res.status, detail: "stream is encrypted (DRM); not supported" };
    return { ok, status: res.status, detail: ok ? `${source.kind.toUpperCase()} manifest` : "not a valid manifest" };
  },
};
