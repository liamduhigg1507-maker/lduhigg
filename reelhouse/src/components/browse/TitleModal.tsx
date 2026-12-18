"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getStream, similarTitles, top10Rank } from "@/lib/catalog";
import { cx, formatRuntime, lengthLabel } from "@/lib/format";
import { useProgress } from "@/lib/store";
import type { Title } from "@/lib/types";
import { Artwork } from "../Artwork";
import { AutoPreview } from "../AutoPreview";
import { HdBadge, MatchScore, MaturityBadge, Top10Badge } from "../Badges";
import { ChevronDownIcon, CloseIcon, PlayIcon, VolumeIcon } from "../icons";
import { useBrowse } from "./BrowseProvider";
import { CircleButton, MyListButton, RateButton, watchHref } from "./TitleActions";

interface Props {
  title: Title;
  onClose: () => void;
  onOpen: (t: Title) => void;
}

export function TitleModal({ title, onClose, onOpen }: Props) {
  const { profile, canSee } = useBrowse();
  const progress = useProgress(profile?.id)[title.id];
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showAllSimilar, setShowAllSimilar] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const similar = similarTitles(title, undefined, 12).filter(canSee);
  const rank = top10Rank(title.id);
  const stream = getStream(title.streamId);
  const resumeEpisode = progress?.episode;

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

        {/* Header: artwork, muted preview, title and actions */}
        <div className="relative aspect-video">
          <Artwork title={title} variant="backdrop" sizes="850px" priority className="absolute inset-0" />
          <AutoPreview title={title} delayMs={800} maxSeconds={60} muted={muted} onPlayingChange={setPlaying} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/10 to-transparent" />
          <div className="absolute bottom-[8%] left-[5%] right-[5%]">
            <h2
              id="title-modal-heading"
              className="mb-4 max-w-[80%] font-display text-[clamp(1.8rem,5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.7)]"
            >
              {title.name}
            </h2>
            <div className="flex items-center gap-2">
              <Link
                href={watchHref(title, resumeEpisode)}
                onClick={onClose}
                className="flex items-center gap-2 rounded bg-white px-5 py-1.5 text-base font-bold text-black transition hover:bg-white/75 sm:px-7 sm:text-lg"
              >
                <PlayIcon className="h-6 w-6" /> {progress ? "Resume" : "Play"}
              </Link>
              <MyListButton title={title} className="h-10 w-10" />
              <RateButton title={title} className="h-10 w-10" />
              {playing && (
                <CircleButton label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)} className="ml-auto h-10 w-10 border-white/40 bg-transparent">
                  <VolumeIcon level={muted ? 0 : 1} className="h-5 w-5" />
                </CircleButton>
              )}
            </div>
          </div>
        </div>

        <div className="px-[5%] pb-10">
          {/* Overview */}
          <div className="grid gap-6 pt-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-8">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-white/70">
                <MatchScore value={title.match} />
                <span>{title.year}</span>
                <span>{lengthLabel(title)}</span>
                <HdBadge />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14px] text-white/90">
                <MaturityBadge rating={title.maturity} />
                <span className="text-white/70">{title.maturityNote}</span>
              </div>
              {rank && (
                <p className="mt-4 flex items-center gap-2 text-lg font-semibold">
                  <Top10Badge className="text-[1.6rem]" /> #{rank} in {title.type === "series" ? "Series" : "Films"} Today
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
              <MetaLine label="Genres" items={title.genres} />
              {title.moods.length > 0 && <MetaLine label="This title is" items={title.moods} />}
            </dl>
          </div>

          {/* Episodes */}
          {title.type === "series" && title.episodes && (
            <section className="mt-10" aria-labelledby="episodes-heading">
              <div className="mb-4 flex items-center justify-between">
                <h3 id="episodes-heading" className="text-2xl font-bold">
                  Episodes
                </h3>
                <span className="rounded border border-white/30 bg-[#242424] px-3 py-1.5 text-sm font-semibold">Season 1</span>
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
                        <p className="mt-1 line-clamp-2 text-sm text-white/65 sm:line-clamp-3">{ep.synopsis}</p>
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
                  <div key={t.id} className="flex flex-col overflow-hidden rounded-md bg-[#2f2f2f]">
                    <button
                      type="button"
                      onClick={() => {
                        onOpen(t);
                        scrollRef.current?.scrollTo({ top: 0 });
                      }}
                      className="relative block text-left"
                      aria-label={`${t.name}. More info`}
                    >
                      <Artwork title={t} variant="card" sizes="260px" className="aspect-video" />
                      <span className="absolute right-2 top-2 text-sm font-semibold drop-shadow">{lengthLabel(t)}</span>
                    </button>
                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 text-sm">
                          <MatchScore value={t.match} className="block" />
                          <div className="flex items-center gap-2">
                            <MaturityBadge rating={t.maturity} />
                            <span className="text-white/70">{t.year}</span>
                          </div>
                        </div>
                        <MyListButton title={t} className="h-9 w-9" />
                      </div>
                      <p className="mt-3 line-clamp-4 text-[13px] leading-snug text-white/70">{t.synopsis}</p>
                    </div>
                  </div>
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
              {title.creators.length > 0 && <MetaLine label={title.type === "series" ? "Creators" : "Director"} items={title.creators} />}
              {title.cast.length > 0 && <MetaLine label="Cast" items={title.cast} />}
              <MetaLine label="Genres" items={title.genres} />
              {title.moods.length > 0 && <MetaLine label="This title is" items={title.moods} />}
              <div className="flex flex-wrap items-center gap-2">
                <dt className="text-white/50">Maturity rating:</dt>
                <dd className="flex items-center gap-2">
                  <MaturityBadge rating={title.maturity} /> {title.maturityNote}
                </dd>
              </div>
            </dl>
            <p className="mt-6 rounded border border-white/10 bg-white/[0.03] p-3 text-[12px] leading-relaxed text-white/55">
              {title.isOpenFilm
                ? "This is a real open-source film. "
                : title.source === "tmdb"
                  ? "Details and artwork from TMDB. TMDB has no video, so this demo plays an open-source sample. "
                  : "Made-up demo title. Playback uses an open-source sample. "}
              Video: {stream.label}. {stream.credit}{" "}
              <a href={stream.licenceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                Licence
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>,
    document.body,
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

function trapFocus(e: KeyboardEvent, root: HTMLElement) {
  const focusable = root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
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
