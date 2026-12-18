/**
 * Check every playback source and subtitle file in the content manifests:
 * the video must be reachable with the right content type (DRM-free for
 * HLS/DASH), and each subtitle file must download.
 *   npm run check:sources
 * Exits non-zero if anything fails.
 */
import { loadManifests } from "../src/server/catalog/manifest";
import { getPlaybackProvider } from "../src/server/providers";
import { probe, sourceId, type SourceRef } from "../src/server/providers/types";

interface Job {
  label: string;
  ref: SourceRef;
  titleId: string;
  episode: number;
  index: number;
}

async function main() {
  const { titles } = loadManifests();
  const jobs: Job[] = [];
  for (const t of titles) {
    (t.sources ?? []).forEach((ref, index) => jobs.push({ label: t.name, ref, titleId: t.id, episode: 0, index }));
    for (const e of t.episodes ?? []) e.sources.forEach((ref, index) => jobs.push({ label: `${t.name} E${e.number}`, ref, titleId: t.id, episode: e.number, index }));
  }

  let failures = 0;
  const run = async (job: Job) => {
    const provider = getPlaybackProvider(job.ref.provider)!;
    const ctx = { titleId: job.titleId, episode: job.episode, index: job.index };
    const source = { ...provider.resolve(job.ref, ctx), id: sourceId(ctx), subtitles: [] };
    const result = await provider.check(source);
    const subs = await Promise.all(
      (job.ref.subtitles ?? []).map(async (_s, i) => {
        const url = provider.subtitleUrl(job.ref, i);
        if (!url) return false;
        const res = await probe(url, { headers: { Range: "bytes=0-1023" } });
        return !(res instanceof Error) && (res.status === 200 || res.status === 206);
      }),
    );
    const subsOk = subs.filter(Boolean).length;
    const ok = result.ok && subsOk === subs.length;
    if (!ok) failures++;
    const subText = subs.length ? `, subtitles ${subsOk}/${subs.length}` : "";
    console.log(`${ok ? "OK  " : "FAIL"} ${job.label} [${provider.name}, ${source.kind}${subText}]${result.ok ? "" : ` ${result.detail ?? result.status ?? ""}`}`);
  };

  for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(run));
  console.log(`\n${jobs.length - failures}/${jobs.length} sources OK.`);
  if (failures) process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
