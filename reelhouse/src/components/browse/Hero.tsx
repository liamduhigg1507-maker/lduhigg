"use client";

import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/format";
import type { Title } from "@/lib/types";
import { Artwork } from "../Artwork";
import { useCatalog } from "../CatalogProvider";
import { AutoPreview } from "../AutoPreview";
import { Top10Badge } from "../Badges";
import { InfoIcon, PlayIcon, ReplayIcon, VolumeIcon } from "../icons";
import { useBrowse } from "./BrowseProvider";
import { watchHref } from "./TitleActions";

export function Hero({ title }: { title: Title }) {
  const { openTitle } = useBrowse();
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [round, setRound] = useState(0);
  const rank = useCatalog().top10Rank(title.id);
  const external = title.availability === "external";

  return (
    <section aria-label={`Featured: ${title.name}`} className="relative h-[78vh] min-h-[460px] w-full sm:h-[56.25vw] sm:max-h-[90vh]">
      <div className="absolute inset-0">
        <Artwork title={title} variant="backdrop" priority sizes="100vw" className="absolute inset-0" />
        <AutoPreview key={round} title={title} delayMs={2500} maxSeconds={40} muted={muted}
          onPlayingChange={(p) => {
            setPlaying(p);
            if (p) setPlayed(true);
          }}
        />
        {/* Shade on the left for text, and a fade into the page at the bottom. */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent to-[#141414]" />
      </div>

      <div className="absolute bottom-[22%] left-[4%] right-[4%] flex flex-col items-start sm:right-auto sm:max-w-[42%] sm:bottom-[32%]">
        <p className="mb-2 text-xs font-bold tracking-[0.3em] text-white/80 sm:text-sm">
          {title.type === "series" ? "SERIES" : "FILM"} · {title.year}
        </p>
        <h1
          className={cx(
            "font-display font-black uppercase leading-[0.9] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)] transition-all duration-700",
            "text-[clamp(2.6rem,7vw,6.5rem)]",
            playing && "sm:text-[clamp(2.2rem,5vw,4.6rem)]",
          )}
        >
          {title.name}
        </h1>
        {rank && (
          <p className="mt-4 flex items-center gap-2 text-[clamp(0.95rem,1.5vw,1.4rem)] font-semibold drop-shadow">
            <Top10Badge className="text-[1.6em]" /> #{rank} Most Viewed
          </p>
        )}
        <p
          className={cx(
            "mt-3 hidden text-[clamp(0.95rem,1.25vw,1.35rem)] leading-snug text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] transition-all duration-700 sm:line-clamp-3",
            playing && "sm:max-h-0 sm:opacity-0",
          )}
        >
          {title.synopsis}
        </p>
        <div className="mt-5 flex gap-3">
          {external ? (
            <button
              type="button"
              onClick={() => openTitle(title)}
              className="flex items-center gap-2 rounded bg-white px-5 py-2 text-base font-bold text-black transition hover:bg-white/75 sm:px-7 sm:py-2.5 sm:text-lg"
            >
              <PlayIcon className="h-6 w-6 sm:h-7 sm:w-7" /> Trailer
            </button>
          ) : (
            <Link
              href={watchHref(title)}
              className="flex items-center gap-2 rounded bg-white px-5 py-2 text-base font-bold text-black transition hover:bg-white/75 sm:px-7 sm:py-2.5 sm:text-lg"
            >
              <PlayIcon className="h-6 w-6 sm:h-7 sm:w-7" /> Play
            </Link>
          )}
          <button
            type="button"
            onClick={() => openTitle(title)}
            className="flex items-center gap-2 rounded bg-[rgba(109,109,110,0.7)] px-5 py-2 text-base font-bold text-white transition hover:bg-[rgba(109,109,110,0.45)] sm:px-7 sm:py-2.5 sm:text-lg"
          >
            <InfoIcon className="h-6 w-6 sm:h-7 sm:w-7" /> More Info
          </button>
        </div>
      </div>

      <div className="absolute bottom-[32%] right-0 hidden items-center gap-3 sm:flex">
        {(playing || played) && (
        <button
          type="button"
          aria-label={playing ? (muted ? "Unmute preview" : "Mute preview") : "Replay preview"}
          onClick={() => (playing ? setMuted((m) => !m) : setRound((r) => r + 1))}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/60 text-white transition hover:bg-white/10"
        >
          {playing ? <VolumeIcon level={muted ? 0 : 1} className="h-5 w-5" /> : <ReplayIcon className="h-5 w-5" />}
        </button>
        )}
        <span className="border-l-[3px] border-white/70 bg-black/35 py-1.5 pl-3 pr-[3.5vw] text-sm font-medium text-white sm:text-base">
          {title.maturity}
        </span>
      </div>
    </section>
  );
}
