import type { Catalog } from "@/lib/types";
import { tmdbEnabled } from "@/server/providers/tmdb";

/** Credits and provenance: every playable title's licence and host. */
export function Footer({ catalog }: { catalog: Catalog }) {
  const playable = catalog.titles.filter((t) => t.availability === "playable" && t.licence);
  const licences = new Map<string, { url: string; count: number }>();
  for (const t of playable) {
    const l = t.licence!;
    const entry = licences.get(l.name) ?? { url: l.url, count: 0 };
    entry.count++;
    licences.set(l.name, entry);
  }
  const hosts = new Set(playable.flatMap((t) => [...t.sources, ...(t.episodes ?? []).flatMap((e) => e.sources)]).map((s) => s.host ?? s.providerName));

  return (
    <footer className="mx-auto max-w-[980px] px-[4%] pb-12 pt-8 text-[13px] text-[#808080]">
      <p className="font-semibold text-white/70">Reelhouse streams only films and shows it has the right to show.</p>
      <p className="mt-1">
        Every title that plays here is in the public domain in the United States or under a Creative Commons licence. Each title&apos;s
        details show its licence and where the video comes from. Public-domain status can differ in other countries. Ratings are Reelhouse
        advisories, not official classifications. Reelhouse is not affiliated with any streaming service.
      </p>
      <h2 className="mb-2 mt-6 text-white/60">Licences</h2>
      <ul className="space-y-1">
        {[...licences].map(([name, l]) => (
          <li key={name}>
            <a href={l.url} target="_blank" rel="noreferrer" className="underline hover:text-white/80">
              {name}
            </a>{" "}
            ({l.count} title{l.count === 1 ? "" : "s"})
          </li>
        ))}
      </ul>
      <h2 className="mb-2 mt-6 text-white/60">Video hosts</h2>
      <p>{[...hosts].join(" · ")}</p>
      <p className="mt-4">
        Metadata from Wikidata (CC0). Posters from Wikimedia Commons, credited on each title. Backdrops are frames from the films.
      </p>
      {tmdbEnabled() && (
        <p className="mt-2">
          This product uses the TMDB API but is not endorsed or certified by TMDB. Where-to-watch data from JustWatch via TMDB.
        </p>
      )}
    </footer>
  );
}
