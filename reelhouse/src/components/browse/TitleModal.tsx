"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { similarTitles, sourcesFor } from "@/lib/catalog";
import { cx, formatRuntime, lengthLabel } from "@/lib/format";
import { useMatch, useProgress } from "@/lib/store";
import type { Title, WhereToWatch } from "@/lib/types";
import { Artwork } from "../Artwork";
import { AutoPreview } from "../AutoPreview";
import { useCatalog } from "../CatalogProvider";
import { MatchScore, MaturityBadge, Top10Badge } from "../Badges";
import { CheckIcon, ChevronDownIcon, CloseIcon, PlayIcon, VolumeIcon } from "../icons";
import { useBrowse } from "./BrowseProvider";
import { CircleButton, MyListButton, RateButton, watchHref } from "./TitleActions";

interface Props {
  title: Title;
  onClose: () => void;
  onOpen: (t: Title) => void;
}

interface SourceStatus {
  sourceId: string;
  ok: boolean;
  detail?: string;
  checkedAt: number;
}

export function TitleModal({ title, onClose, onOpen }: Props) {
  const { profile, canSee } = useBrowse();
  const { catalog, top10Rank } = useCatalog();
  const progress = useProgress(profile?.id)[title.id];
  const match = useMatch(profile?.id, title.id);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [showAllSimilar, setShowAllSimilar] = useState(false);
  const [status, setStatus] = useState<SourceStatus[] | null>(null);
  const [where, setWhere] = useState<WhereToWatch | null | undefined>(undefined);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const external = title.availability === "external";

  // Lock page scroll, focus the dialog, close on Escape, give focus back on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) trapFocus(e, panelRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  // Playable titles: is the source reachable right now? External titles: where to watch them.
  useEffect(() => {
    const ctrl = new AbortController();
    if (external) {
      fetch(`/api/titles/${title.id}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { whereToWatch: WhereToWatch | null } | null) => setWhere(d?.whereToWatch ?? null))
        .catch(() => {});
    } else {
      fetch(`/api/availability/${title.id}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { sources: SourceStatus[] } | null) => d && setStatus(d.sources))
        .catch(() => {});
    }
    return () => ctrl.abort();
  }, [title.id, external]);

  const similar = similarTitles(title, catalog.titles, 12).filter(canSee);
  const rank = top10Rank(title.id);
  const resumeEpisode = progress?.episode;
  const source = sourcesFor(title, resumeEpisode)[0];
  const allOk = status ? status.every((s) => s.ok) : null;

  return createPortal(
    <div
      ref={scrollRef}
      className="fixed inset-0 z-[60] overflow-y-auto bg-black/70 animate-[fade-in_200ms_ease-out]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="title-modal-heading"
        className="relative mx-auto my-0 w-full max-w-[850px] overflow-hidden bg-[#181818] shadow-2xl sm:my-8 sm:w-[94%] sm:rounded-lg animate-[pop-in_250ms_ease-out]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-[#181818] text-white ring-white/80 focus-visible:ring-2"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {/* Header: artwork, muted preview (or the official trailer), title and actions */}
        <div className="relative aspect-video">
          <Artwork title={title} variant="backdrop" sizes="850px" priority className="absolute inset-0" />
          {trailerOpen && title.trailer ? (
            <iframe
              title={`${title.name}: ${title.trailer.name}`}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(title.trailer.key)}?autoplay=1&rel=0&modestbranding=1`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="absolute inset-0 z-10 h-full w-full"
            />
          ) : (
            <>
              {!external && <AutoPreview title={title} delayMs={800} maxSeconds={60} muted={muted} onPlayingChange={setPlaying} />}
              <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/10 to-transparent" />
              <div className="absolute bottom-[8%] left-[5%] right-[5%]">
                <h2
                  id="title-modal-heading"
                  className="mb-4 max-w-[80%] font-display text-[clamp(1.8rem,5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.7)]"
                >
                  {title.name}
                </h2>
                <div className="flex items-center gap-2">
                  {!external ? (
                    <Link
                      href={watchHref(title, resumeEpisode)}
                      onClick={onClose}
                      className="flex items-center gap-2 rounded bg-white px-5 py-1.5 text-base font-bold text-black transition hover:bg-white/75 sm:px-7 sm:text-lg"
                    >
                      <PlayIcon className="h-6 w-6" /> {progress ? "Resume" : "Play"}
                    </Link>
                  ) : title.trailer ? (
                    <button
                      type="button"
                      onClick={() => setTrailerOpen(true)}
                      className="flex items-center gap-2 rounded bg-white px-5 py-1.5 text-base font-bold text-black transition hover:bg-white/75 sm:px-7 sm:text-lg"
                    >
                      <PlayIcon className="h-6 w-6" /> Watch Trailer
                    </button>
                  ) : null}
                  <MyListButton title={title} className="h-10 w-10" />
                  <RateButton title={title} className="h-10 w-10" />
                  {playing && (
                    <CircleButton label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)} className="ml-auto h-10 w-10 border-white/40 bg-transparent">
                      <VolumeIcon level={muted ? 0 : 1} className="h-5 w-5" />
                    </CircleButton>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        {trailerOpen && (
          <div className="flex items-center justify-between gap-3 px-[5%] pt-4">
            <h2 id="title-modal-heading" className="font-display text-2xl font-black uppercase">
              {title.name}
            </h2>
            <button type="button" onClick={() => setTrailerOpen(false)} className="text-sm text-white/70 underline hover:text-white">
              Close trailer
            </button>
          </div>
        )}

        <div className="px-[5%] pb-10">
          {/* Overview */}
          <div className="grid gap-6 pt-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-8">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-white/70">
                {match !== undefined && <MatchScore value={match} />}
                <span>{title.year}</span>
                {lengthLabel(title) && <span>{lengthLabel(title)}</span>}
                {external && <span className="rounded border border-white/30 px-1.5 text-[12px]">Not streaming here</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14px] text-white/90">
                <MaturityBadge rating={title.maturity} />
                <span className="text-white/70">{title.maturityNote}</span>
              </div>
              {rank && (
                <p className="mt-4 flex items-center gap-2 text-lg font-semibold">
                  <Top10Badge className="text-[1.6rem]" /> #{rank} Most Viewed
                </p>
              )}
              {progress && progress.d > 0 && (
                <div className="mt-4 flex items-center gap-3 text-sm text-white/70">
                  <div className="h-[3px] w-40 rounded-full bg-white/25">
                    <div className="h-full rounded-full bg-[var(--color-ember)]" style={{ width: `${(progress.t / progress.d) * 100}%` }} />
                  </div>
                  {progress.episode ? `E${progress.episode}: ` : ""}
                  {Math.max(1, Math.round((progress.d - progress.t) / 60))} min left
                </div>
              )}
              <p className="mt-4 text-[15px] leading-relaxed text-white">{title.synopsis}</p>
            </div>
            <dl className="space-y-3 text-[14px]">
              {title.cast.length > 0 && <MetaLine label="Cast" items={title.cast.slice(0, 3)} more={title.cast.length > 3} />}
              {title.directors.length > 0 && <MetaLine label={title.directors.length > 1 ? "Directors" : "Director"} items={title.directors} />}
              <MetaLine label="Genres" items={title.genres} />
              {title.moods.length > 0 && <MetaLine label="This title is" items={title.moods} />}
            </dl>
          </div>

          {/* Where to watch (titles Reelhouse can't stream) */}
          {external && <WhereToWatchPanel where={where} />}

          {/* Episodes */}
          {title.type === "series" && title.episodes && title.episodes.length > 0 && (
            <section className="mt-10" aria-labelledby="episodes-heading">
              <div className="mb-4 flex items-center justify-between">
                <h3 id="episodes-heading" className="text-2xl font-bold">
                  Episodes
                </h3>
                <span className="rounded border border-white/30 bg-[#242424] px-3 py-1.5 text-sm font-semibold">
                  {title.episodes.length} episode{title.episodes.length === 1 ? "" : "s"}
                </span>
              </div>
              <ol className="divide-y divide-white/10 border-t border-white/10">
                {title.episodes.map((ep) => (
                  <li key={ep.number}>
                    <Link
                      href={watchHref(title, ep.number)}
                      onClick={onClose}
                      className={cx(
                        "group flex items-center gap-4 rounded-md px-2 py-5 transition hover:bg-white/5 sm:px-4",
                        ep.number === resumeEpisode && "bg-white/[0.07]",
                      )}
                    >
                      <span className="w-6 shrink-0 text-center text-2xl text-white/60">{ep.number}</span>
                      <div className="relative w-28 shrink-0 overflow-hidden rounded sm:w-36">
                        <Artwork title={title} variant="card" showName={false} sizes="150px" className="aspect-video" />
                        <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                          <span className="grid h-9 w-9 place-items-center rounded-full border border-white bg-black/50">
                            <PlayIcon className="h-4 w-4" />
                          </span>
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h4 className="truncate font-semibold">{ep.name}</h4>
                          <span className="shrink-0 text-sm text-white/70">{formatRuntime(ep.runtimeMin)}</span>
                        </div>
                        {ep.synopsis && <p className="mt-1 line-clamp-2 text-sm text-white/65 sm:line-clamp-3">{ep.synopsis}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* More like this */}
          {similar.length > 0 && (
            <section className="mt-10" aria-labelledby="similar-heading">
              <h3 id="similar-heading" className="mb-4 text-2xl font-bold">
                More Like This
              </h3>
              <div className={cx("relative grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4", !showAllSimilar && "max-h-[44rem] overflow-hidden")}>
                {similar.map((t) => (
                  <SimilarCard
                    key={t.id}
                    title={t}
                    onOpen={() => {
                      onOpen(t);
                      scrollRef.current?.scrollTo({ top: 0 });
                    }}
                  />
                ))}
                {!showAllSimilar && similar.length > 6 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#181818] to-transparent" />
                )}
              </div>
              {similar.length > 6 && (
                <div className="relative mt-2 flex justify-center border-b-2 border-[#404040]">
                  <CircleButton
                    label={showAllSimilar ? "Show less" : "Show more"}
                    onClick={() => setShowAllSimilar((s) => !s)}
                    className="h-10 w-10 translate-y-1/2"
                  >
                    <ChevronDownIcon className={cx("h-6 w-6 transition", showAllSimilar && "rotate-180")} />
                  </CircleButton>
                </div>
              )}
            </section>
          )}

          {/* About */}
          <section className="mt-12" aria-labelledby="about-heading">
            <h3 id="about-heading" className="mb-4 text-2xl">
              About <strong>{title.name}</strong>
            </h3>
            <dl className="space-y-2 text-[14px]">
              {title.directors.length > 0 && <MetaLine label={title.directors.length > 1 ? "Directors" : "Director"} items={title.directors} />}
              {title.creators.length > 0 && <MetaLine label="Created by" items={title.creators} />}
              {title.cast.length > 0 && <MetaLine label="Cast" items={title.cast} />}
              <MetaLine label="Genres" items={title.genres} />
              {title.moods.length > 0 && <MetaLine label="This title is" items={title.moods} />}
              <div className="flex flex-wrap items-center gap-2">
                <dt className="text-white/50">Rating:</dt>
                <dd className="flex flex-wrap items-center gap-2">
                  <MaturityBadge rating={title.maturity} /> {title.maturityNote}
                  <span className="text-white/45">({title.ratingSource})</span>
                </dd>
              </div>
              <ExternalLinks title={title} />
            </dl>

            {/* Provenance: where the video comes from and why it may be streamed */}
            {!external && source && (
              <div className="mt-6 space-y-2 rounded border border-white/10 bg-white/[0.03] p-4 text-[13px] leading-relaxed text-white/65">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white/85">Streaming from {source.providerName}</span>
                  {allOk === true && (
                    <span className="inline-flex items-center gap-1 text-[var(--color-match)]">
                      <CheckIcon className="h-3.5 w-3.5" /> Available
                      <span className="text-white/40">· checked {timeAgo(Math.min(...status!.map((s) => s.checkedAt)))}</span>
                    </span>
                  )}
                  {allOk === false && <span className="text-[#e87c03]">Some sources are unreachable right now</span>}
                  {allOk === null && <span className="text-white/40">Checking availability…</span>}
                </p>
                {title.licence && (
                  <p>
                    <a href={title.licence.url} target="_blank" rel="noreferrer" className="underline hover:text-white">
                      {title.licence.name}
                    </a>
                    : {title.licence.basis}
                    {title.licence.attribution && <> {title.licence.attribution}.</>}
                  </p>
                )}
                {source.pageUrl && (
                  <p>
                    Source:{" "}
                    <a href={source.pageUrl} target="_blank" rel="noreferrer" className="break-all underline hover:text-white">
                      {source.pageUrl.replace(/^https:\/\//, "")}
                    </a>
                  </p>
                )}
                {title.popularity && (
                  <p>
                    Popularity: {title.popularity.value.toLocaleString("en-AU")} {title.popularity.source}
                    {title.popularity.asOf && ` (as of ${title.popularity.asOf})`}.
                  </p>
                )}
                {title.posterCredit && (
                  <p>
                    Poster:{" "}
                    <a href={title.posterCredit.page} target="_blank" rel="noreferrer" className="underline hover:text-white">
                      Wikimedia Commons
                    </a>{" "}
                    ({title.posterCredit.licence}). Backdrop: a frame from the film.
                  </p>
                )}
                <p className="text-white/40">Rights are checked for the United States. Public-domain status can differ in other countries.</p>
              </div>
            )}
            {external && (
              <p className="mt-6 rounded border border-white/10 bg-white/[0.03] p-4 text-[13px] leading-relaxed text-white/60">
                Details, artwork and trailer from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Reelhouse doesn&apos;t
                have the rights to stream this title, so it shows where you can watch it instead.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SimilarCard({ title, onOpen }: { title: Title; onOpen: () => void }) {
  const { profile } = useBrowse();
  const match = useMatch(profile?.id, title.id);
  return (
    <div className="flex flex-col overflow-hidden rounded-md bg-[#2f2f2f]">
      <button type="button" onClick={onOpen} className="relative block text-left" aria-label={`${title.name}. More info`}>
        <Artwork title={title} variant="card" sizes="260px" className="aspect-video" />
        <span className="absolute right-2 top-2 text-sm font-semibold drop-shadow">{lengthLabel(title)}</span>
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 text-sm">
            {match !== undefined && <MatchScore value={match} className="block" />}
            <div className="flex items-center gap-2">
              <MaturityBadge rating={title.maturity} />
              <span className="text-white/70">{title.year}</span>
            </div>
          </div>
          <MyListButton title={title} className="h-9 w-9" />
        </div>
        <p className="mt-3 line-clamp-4 text-[13px] leading-snug text-white/70">{title.synopsis}</p>
      </div>
    </div>
  );
}

const WATCH_TYPE_LABEL: Record<string, string> = { stream: "Stream", free: "Free", ads: "Free with ads", rent: "Rent", buy: "Buy" };

function WhereToWatchPanel({ where }: { where: WhereToWatch | null | undefined }) {
  return (
    <section className="mt-8 rounded-md border border-white/10 bg-white/[0.03] p-4" aria-labelledby="where-heading">
      <h3 id="where-heading" className="text-lg font-bold">
        Where to watch{where ? ` in ${where.region === "AU" ? "Australia" : where.region}` : ""}
      </h3>
      {where === undefined && <p className="mt-2 text-sm text-white/50">Looking up streaming services…</p>}
      {where === null && <p className="mt-2 text-sm text-white/60">No streaming, rental or purchase options are listed for your region right now.</p>}
      {where && (
        <>
          <ul className="mt-3 flex flex-wrap gap-2">
            {where.options.map((o) => (
              <li key={`${o.provider}-${o.type}`} className="flex items-center gap-2 rounded bg-white/[0.06] py-1 pl-1 pr-3 text-sm">
                {o.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.logo} alt="" width={28} height={28} className="h-7 w-7 rounded" />
                ) : (
                  <span className="h-7 w-7 rounded bg-white/10" />
                )}
                <span>
                  {o.provider} <span className="text-white/50">· {WATCH_TYPE_LABEL[o.type]}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-white/50">
            Availability from JustWatch via TMDB.{" "}
            <a href={where.link} target="_blank" rel="noreferrer" className="underline hover:text-white">
              See all options
            </a>
          </p>
        </>
      )}
    </section>
  );
}

function ExternalLinks({ title }: { title: Title }) {
  const links = [
    title.externalIds.imdb && { href: `https://www.imdb.com/title/${title.externalIds.imdb}/`, label: "IMDb" },
    title.externalIds.wikidata && { href: `https://www.wikidata.org/wiki/${title.externalIds.wikidata}`, label: "Wikidata" },
    title.externalIds.tmdb && { href: `https://www.themoviedb.org/${title.externalIds.tmdb}`, label: "TMDB" },
  ].filter(Boolean) as { href: string; label: string }[];
  if (links.length === 0) return null;
  return (
    <div className="leading-snug">
      <dt className="inline text-white/50">More info: </dt>
      <dd className="inline">
        {links.map((l, i) => (
          <span key={l.label}>
            {i > 0 && ", "}
            <a href={l.href} target="_blank" rel="noreferrer" className="underline hover:text-white/80">
              {l.label}
            </a>
          </span>
        ))}
      </dd>
    </div>
  );
}

function MetaLine({ label, items, more }: { label: string; items: string[]; more?: boolean }) {
  return (
    <div className="leading-snug">
      <dt className="inline text-white/50">{label}: </dt>
      <dd className="inline text-white">
        {items.join(", ")}
        {more && <span className="italic">, more</span>}
      </dd>
    </div>
  );
}

function timeAgo(ms: number): string {
  const mins = Math.round((Date.now() - ms) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)} h ago`;
}

function trapFocus(e: KeyboardEvent, root: HTMLElement) {
  const focusable = root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])');
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
