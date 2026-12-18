"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cx, lengthLabel } from "@/lib/format";
import type { Title, WatchProgress } from "@/lib/types";
import { Artwork } from "../Artwork";
import { AutoPreview } from "../AutoPreview";
import { MatchScore, MaturityBadge, Top10Badge } from "../Badges";
import { ChevronDownIcon, VolumeIcon } from "../icons";
import { useBrowse } from "./BrowseProvider";
import { CircleButton, MyListButton, PlayCircle, RateButton } from "./TitleActions";
import { useMatch } from "@/lib/store";
import { useCatalog } from "../CatalogProvider";

interface Props {
  title: Title;
  progress?: WatchProgress;
  variant?: "card" | "poster";
  priority?: boolean;
}

const OPEN_DELAY = 450;

function canHover(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function TitleCard({ title, progress, variant = "card", priority }: Props) {
  const { openTitle } = useBrowse();
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

  const close = useCallback(() => {
    clearTimeout(timer.current);
    setAnchor(null);
  }, []);

  const onEnter = () => {
    if (!canHover()) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (ref.current) setAnchor(ref.current.getBoundingClientRect());
    }, OPEN_DELAY);
  };
  const onLeave = () => {
    // Once the preview is open it covers the card, so only cancel a pending open.
    if (!anchor) clearTimeout(timer.current);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  const pct = progress && progress.d ? Math.min(100, (progress.t / progress.d) * 100) : 0;

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => {
          close();
          openTitle(title);
        }}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        aria-label={`${title.name}. More info`}
        className="group/card block w-full rounded-md text-left outline-none ring-white/80 focus-visible:ring-2"
      >
        <Artwork
          title={title}
          variant={variant}
          priority={priority}
          sizes={variant === "poster" ? "(max-width: 640px) 30vw, 12vw" : undefined}
          className={cx(
            "rounded-md transition duration-300 group-hover/card:brightness-110",
            variant === "poster" ? "aspect-[2/3]" : "aspect-video",
          )}
        />
        {progress && (
          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/25" aria-label={`${Math.round(pct)}% watched`}>
            <div className="h-full bg-[var(--color-ember)]" style={{ width: `${pct}%` }} />
          </div>
        )}
      </button>
      {anchor && <HoverPreview title={title} anchor={anchor} onClose={close} progress={progress} />}
    </>
  );
}

function HoverPreview({
  title,
  anchor,
  onClose,
  progress,
}: {
  title: Title;
  anchor: DOMRect;
  onClose: () => void;
  progress?: WatchProgress;
}) {
  const { openTitle, profile } = useBrowse();
  const { top10Rank } = useCatalog();
  const match = useMatch(profile?.id, title.id);
  const [shown, setShown] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  // Size and place the preview: 1.5x the card, centred on it, kept inside the viewport.
  const vw = document.documentElement.clientWidth;
  const width = Math.min(Math.max(anchor.width * 1.5, 280), vw - 16);
  const imgH = (width * 9) / 16;
  const left = Math.min(Math.max(anchor.left + anchor.width / 2 - width / 2, 8), vw - width - 8);
  const top = anchor.top + window.scrollY + anchor.height / 2 - imgH / 2;
  const originX = ((anchor.left + anchor.width / 2 - left) / width) * 100;
  const startScale = anchor.width / width;

  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const onScroll = () => onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const rank = top10Rank(title.id);

  return createPortal(
    <div
      role="dialog"
      aria-label={`${title.name} preview`}
      onMouseLeave={onClose}
      className="absolute z-50 overflow-hidden rounded-md bg-[#181818] shadow-[0_10px_40px_rgba(0,0,0,0.75)] transition-[transform,opacity] duration-200 ease-out"
      style={{
        top,
        left,
        width,
        transformOrigin: `${originX}% ${(imgH / 2 / (imgH + 120)) * 100}%`,
        transform: shown ? "scale(1)" : `scale(${startScale})`,
        opacity: shown ? 1 : 0,
      }}
    >
      <div
        className="relative aspect-video cursor-pointer"
        onClick={() => {
          onClose();
          openTitle(title);
        }}
      >
        <Artwork title={title} variant="card" sizes="400px" className="absolute inset-0" />
        <AutoPreview title={title} delayMs={900} maxSeconds={30} muted={muted} onPlayingChange={setPlaying} />
        {playing && (
          <CircleButton
            label={muted ? "Unmute" : "Mute"}
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            className="absolute bottom-3 right-3 h-8 w-8 border-white/40 bg-black/40"
          >
            <VolumeIcon level={muted ? 0 : 1} className="h-4 w-4" />
          </CircleButton>
        )}
      </div>

      <div className="space-y-2.5 p-4 text-sm">
        <div className="flex items-center gap-2">
          <PlayCircle title={title} className="h-9 w-9" onClick={onClose} />
          <MyListButton title={title} className="h-9 w-9" />
          <RateButton title={title} className="h-9 w-9" />
          <CircleButton
            label="More info"
            onClick={() => {
              onClose();
              openTitle(title);
            }}
            className="ml-auto h-9 w-9"
          >
            <ChevronDownIcon className="h-5 w-5" />
          </CircleButton>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
          {match !== undefined && <MatchScore value={match} />}
          <MaturityBadge rating={title.maturity} />
          <span className="text-white/80">{lengthLabel(title)}</span>
          {title.availability === "external" && <span className="text-white/60">Trailer · Where to watch</span>}
        </div>

        {rank && (
          <p className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Top10Badge className="text-lg" /> #{rank} Most Viewed
          </p>
        )}

        {progress && progress.d > 0 && (
          <p className="text-[12px] text-white/70">
            {progress.episode ? `E${progress.episode} · ` : ""}
            {Math.max(1, Math.round((progress.d - progress.t) / 60))} min left
          </p>
        )}

        <ul className="flex flex-wrap items-center text-[13px] text-white">
          {[...title.moods.slice(0, 2), title.genres[0]].filter(Boolean).map((g, i) => (
            <li key={g} className="flex items-center">
              {i > 0 && <span className="mx-1.5 text-[8px] text-white/40">●</span>}
              {g}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
