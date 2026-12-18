import { probe, type PlaybackProvider, type SourceRef } from "./types";

/**
 * Internet Archive (archive.org). Public-domain and Creative Commons films are
 * served straight from the item's files over HTTPS with byte-range support, so
 * the player streams them progressively.
 *
 * Manifest entry: { "provider": "internet-archive", "identifier": "his_girl_friday",
 *   "file": "his_girl_friday.mp4", "durationSec": 5504,
 *   "subtitles": [{ "file": "his_girl_friday.asr.srt", "lang": "en", "label": "English" }] }
 */

const BASE = "https://archive.org";

function str(ref: SourceRef, key: string): string {
  const v = ref[key];
  return typeof v === "string" ? v : "";
}

function fileUrl(identifier: string, file: string): string {
  return `${BASE}/download/${encodeURIComponent(identifier)}/${file.split("/").map(encodeURIComponent).join("/")}`;
}

export const internetArchive: PlaybackProvider = {
  id: "internet-archive",
  name: "Internet Archive",
  website: "https://archive.org",
  rights:
    "Each item carries its own rights statement. Reelhouse only lists items in the public domain in the United States or under a Creative Commons licence that allows sharing.",
  env: [],

  validate(ref) {
    if (!/^[A-Za-z0-9._-]+$/.test(str(ref, "identifier"))) return "needs a valid identifier";
    if (!str(ref, "file").toLowerCase().endsWith(".mp4")) return "file must be an .mp4 (H.264/AAC plays in every browser)";
    return null;
  },

  resolve(ref) {
    const identifier = str(ref, "identifier");
    return {
      provider: "internet-archive",
      providerName: "Internet Archive",
      kind: "mp4",
      src: fileUrl(identifier, str(ref, "file")),
      durationSec: ref.durationSec ?? 0,
      pageUrl: `${BASE}/details/${encodeURIComponent(identifier)}`,
      host: "archive.org",
    };
  },

  subtitleUrl(ref, i) {
    const sub = ref.subtitles?.[i];
    return sub?.file ? fileUrl(str(ref, "identifier"), sub.file) : undefined;
  },

  async check(source) {
    // A one-byte range request proves the file is there and seekable.
    const res = await probe(source.src, { headers: { Range: "bytes=0-0" } });
    if (res instanceof Error) return { ok: false, detail: res.message };
    await res.body?.cancel();
    const type = res.headers.get("content-type") ?? "";
    const ok = (res.status === 206 || res.status === 200) && /video|octet-stream/.test(type);
    return { ok, status: res.status, detail: ok ? `${type}${res.status === 206 ? ", seekable" : ""}` : `HTTP ${res.status} ${type}` };
  },
};

/** Download counts for a set of items, used as the popularity signal. */
export async function archiveViews(identifiers: string[]): Promise<Record<string, number>> {
  if (identifiers.length === 0) return {};
  const params = new URLSearchParams({ q: `identifier:(${identifiers.join(" OR ")})`, rows: String(identifiers.length), output: "json" });
  params.append("fl[]", "identifier");
  params.append("fl[]", "downloads");
  const res = await probe(`${BASE}/advancedsearch.php?${params}`, {}, 30_000);
  if (res instanceof Error || !res.ok) return {};
  const data = (await res.json()) as { response: { docs: { identifier: string; downloads?: number }[] } };
  return Object.fromEntries(data.response.docs.map((d) => [d.identifier, d.downloads ?? 0]));
}
