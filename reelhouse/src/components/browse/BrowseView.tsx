"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMyList, useProgress, useRatings, useRecommendations } from "@/lib/store";
import type { RowDef, Title } from "@/lib/types";
import { useCatalog } from "../CatalogProvider";
import { Hero } from "./Hero";
import { Row } from "./Row";
import { useBrowse } from "./BrowseProvider";
import { TitleGrid } from "./TitleGrid";

interface Props {
  featured: Title;
  rows: RowDef[];
  /** Shows Continue Watching, picks, trending and My List rows (home page only). */
  personalRows?: boolean;
  /** Extra server-rendered rows, e.g. the TMDB row, placed after the first rows. */
  extra?: ReactNode;
}

/** A browse page: hero, personal rows and catalogue rows, filtered for the active profile. */
export function BrowseView({ featured, rows, personalRows, extra }: Props) {
  const { profile, canSee, query } = useBrowse();
  const { catalog, getTitle } = useCatalog();
  const progress = useProgress(profile?.id);
  const { list } = useMyList(profile?.id);
  const recs = useRecommendations(profile?.id);
  const { ratings } = useRatings(profile?.id);
  const trending = useTrending(personalRows === true);

  const resolve = (ids: string[]) => ids.map((id) => getTitle(id)).filter((t): t is Title => !!t && canSee(t));
  const hero = canSee(featured) ? featured : (catalog.titles.find((t) => t.image && canSee(t)) ?? featured);

  const continueWatching = useMemo(
    () =>
      Object.entries(progress)
        .sort(([, a], [, b]) => b.at - a.at)
        .map(([id]) => getTitle(id))
        .filter((t): t is Title => !!t && canSee(t)),
    [progress, canSee, getTitle],
  );

  if (query.trim()) return <SearchResults query={query} />;

  const myList = resolve(list);
  // Top Picks: new to this profile (not started, rated or saved).
  const known = new Set([...Object.keys(progress), ...list]);
  const picks = resolve(recs.items.map((r) => r.titleId).filter((id) => !known.has(id) && !ratings[id]));
  const because = recs.because ? { seed: getTitle(recs.because.titleId), titles: resolve(recs.because.items) } : null;
  const trendingTitles = resolve(trending);
  const resolved = rows.map((r) => ({ ...r, titles: resolve(r.titleIds) }));
  const profileName = profile?.name ?? "you";

  return (
    <>
      <Hero key={hero.id} title={hero} />
      <div className="relative z-10 -mt-[8vw] pb-12 sm:-mt-[12vw]">
        {personalRows && continueWatching.length > 0 && (
          <Row label={`Continue Watching for ${profileName}`} titles={continueWatching} progress={progress} priority />
        )}
        {resolved.slice(0, 1).map((r) => (
          <Row key={r.id} label={r.label} titles={r.titles} variant={r.variant} priority={!continueWatching.length} />
        ))}
        {personalRows && picks.length >= 3 && <Row label={`Top Picks for ${profileName}`} titles={picks} />}
        {resolved.slice(1, 2).map((r) => (
          <Row key={r.id} label={r.label} titles={r.titles} variant={r.variant} />
        ))}
        {personalRows && myList.length > 0 && <Row label="My List" titles={myList} />}
        {personalRows && because?.seed && because.titles.length >= 2 && (
          <Row label={`Because You Watched ${because.seed.name}`} titles={because.titles} />
        )}
        {personalRows && trendingTitles.length >= 3 && <Row label="Trending on Reelhouse This Week" titles={trendingTitles} />}
        {extra}
        {resolved.slice(2).map((r) => (
          <Row key={r.id} label={r.label} titles={r.titles} variant={r.variant} />
        ))}
      </div>
    </>
  );
}

/** Most-watched titles across Reelhouse profiles this week. */
function useTrending(enabled: boolean): string[] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    fetch("/api/trending", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items: string[] }) => setIds(d.items))
      .catch(() => {});
    return () => ctrl.abort();
  }, [enabled]);
  return ids;
}

/** Full-text search over titles, people, genres and synopses (SQLite FTS5 on the server). */
function SearchResults({ query }: { query: string }) {
  const { canSee } = useBrowse();
  const { getTitle } = useCatalog();
  const q = query.trim();
  const [result, setResult] = useState<{ q: string; ids: string[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d: { ids: string[] }) => {
          setFailed(false);
          setResult({ q, ids: d.ids });
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") setFailed(true);
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  const matches = (result?.ids ?? []).map((id) => getTitle(id)).filter((t): t is Title => !!t && canSee(t));
  const pending = result?.q !== q;

  return (
    <div className="px-[4%] pb-16 pt-28" aria-busy={pending}>
      {failed ? (
        <p className="pt-16 text-center text-white/70">Search isn&apos;t working right now. Please try again.</p>
      ) : !result ? (
        <p className="pt-16 text-center text-white/50">Searching…</p>
      ) : matches.length ? (
        <>
          <p className="mb-6 text-white/60">
            Results for <span className="text-white">&ldquo;{result.q}&rdquo;</span>
          </p>
          <TitleGrid titles={matches} />
        </>
      ) : (
        <div className="mx-auto max-w-md pt-16 text-center text-white/70">
          <p className="text-lg">Your search for &ldquo;{result.q}&rdquo; did not have any matches.</p>
          <p className="mt-4 text-sm">Try a title, an actor or director (Cary Grant, Buster Keaton), or a genre (Horror, Documentaries).</p>
        </div>
      )}
    </div>
  );
}
