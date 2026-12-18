"use client";

import { useMemo, type ReactNode } from "react";
import { catalog, getTitle } from "@/lib/catalog";
import { useMyList, useProgress } from "@/lib/store";
import type { RowDef, Title } from "@/lib/types";
import { Hero } from "./Hero";
import { Row } from "./Row";
import { useBrowse } from "./BrowseProvider";
import { TitleGrid } from "./TitleGrid";

interface Props {
  featured: Title;
  rows: RowDef[];
  /** Shows Continue Watching and My List rows (home page only). */
  personalRows?: boolean;
  /** Extra server-rendered rows, e.g. the TMDB row, placed after the first rows. */
  extra?: ReactNode;
}

/** A browse page: hero, personal rows and catalogue rows, filtered for the active profile. */
export function BrowseView({ featured, rows, personalRows, extra }: Props) {
  const { profile, canSee, query } = useBrowse();
  const progress = useProgress(profile?.id);
  const { list } = useMyList(profile?.id);

  const hero = canSee(featured) ? featured : (catalog.titles.find((t) => t.image && canSee(t)) ?? featured);

  const continueWatching = useMemo(
    () =>
      Object.entries(progress)
        .sort(([, a], [, b]) => b.at - a.at)
        .map(([id]) => getTitle(id))
        .filter((t): t is Title => !!t && canSee(t)),
    [progress, canSee],
  );
  const myList = list.map((id) => getTitle(id)).filter((t): t is Title => !!t && canSee(t));

  if (query.trim()) return <SearchResults query={query} />;

  const resolved = rows.map((r) => ({ ...r, titles: r.titleIds.map((id) => getTitle(id)).filter((t): t is Title => !!t && canSee(t)) }));
  const profileName = profile?.name ?? "you";

  return (
    <>
      <Hero key={hero.id} title={hero} />
      <div className="relative z-10 -mt-[8vw] pb-12 sm:-mt-[12vw]">
        {personalRows && continueWatching.length > 0 && (
          <Row label={`Continue Watching for ${profileName}`} titles={continueWatching} progress={progress} priority />
        )}
        {resolved.slice(0, 2).map((r, i) => (
          <Row key={r.id} label={r.label} titles={r.titles} variant={r.variant} priority={i === 0 && !continueWatching.length} />
        ))}
        {personalRows && myList.length > 0 && <Row label="My List" titles={myList} />}
        {extra}
        {resolved.slice(2).map((r) => (
          <Row key={r.id} label={r.label} titles={r.titles} variant={r.variant} />
        ))}
      </div>
    </>
  );
}

function SearchResults({ query }: { query: string }) {
  const { canSee } = useBrowse();
  const q = query.trim().toLowerCase();
  const matches = catalog.titles.filter(
    (t) =>
      canSee(t) &&
      [t.name, ...t.genres, ...t.moods, ...t.cast, ...t.creators].some((s) => s.toLowerCase().includes(q)),
  );
  return (
    <div className="px-[4%] pb-16 pt-28">
      {matches.length ? (
        <>
          <p className="mb-6 text-white/60">
            Results for <span className="text-white">&ldquo;{query.trim()}&rdquo;</span>
          </p>
          <TitleGrid titles={matches} />
        </>
      ) : (
        <div className="mx-auto max-w-md pt-16 text-center text-white/70">
          <p className="text-lg">Your search for &ldquo;{query.trim()}&rdquo; did not have any matches.</p>
          <p className="mt-4 text-sm">Try a title name, a genre (Comedy, Sci-Fi) or a mood (Feel-Good, Scary).</p>
        </div>
      )}
    </div>
  );
}
