"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import type { Title, WatchProgress } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons";
import { TitleCard } from "./TitleCard";

interface Props {
  label: string;
  titles: Title[];
  variant?: "standard" | "top10";
  progress?: Record<string, WatchProgress>;
  priority?: boolean;
}

/** Horizontally scrolling row with paging arrows and page dots. Native scroll, so touch swiping just works. */
export function Row({ label, titles, variant = "standard", progress, priority }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ page: 0, pages: 1, atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const pages = Math.max(1, Math.ceil((el.scrollWidth - 1) / el.clientWidth));
    const page = Math.round(el.scrollLeft / el.clientWidth);
    setState({
      pages,
      page: Math.min(page, pages - 1),
      atStart: el.scrollLeft <= 4,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, titles.length]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    // Scroll by the visible width minus the edge padding so the next card lines up.
    el.scrollBy({ left: dir * (el.clientWidth - el.clientWidth * 0.08), behavior: "smooth" });
  };

  if (titles.length === 0) return null;
  const headingId = `row-${label.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <section aria-labelledby={headingId} className="group/row relative my-[3vw] first:mt-0">
      <div className="flex items-end justify-between px-[4%]">
        <h2 id={headingId} className="mb-2 text-[clamp(1rem,1.4vw,1.45rem)] font-bold text-[#e5e5e5]">
          {label}
        </h2>
        {state.pages > 1 && (
          <ol className="mb-3 hidden gap-[2px] opacity-0 transition group-hover/row:opacity-100 md:flex" aria-hidden>
            {Array.from({ length: state.pages }, (_, i) => (
              <li key={i} className={cx("h-[2px] w-3", i === state.page ? "bg-white/90" : "bg-white/30")} />
            ))}
          </ol>
        )}
      </div>

      <div className="relative">
        <div
          ref={scroller}
          className="no-scrollbar flex snap-x snap-mandatory scroll-px-[4%] gap-[0.4vw] overflow-x-auto overscroll-x-contain px-[4%] pb-1"
        >
          {titles.map((t, i) =>
            variant === "top10" ? (
              <div key={t.id} className="flex shrink-0 basis-[46%] snap-start items-stretch sm:basis-[31%] md:basis-[23.6%] lg:basis-[19%] xl:basis-[15.8%]">
                <RankNumber rank={i + 1} />
                <div className="w-[52%] shrink-0">
                  <TitleCard title={t} variant="poster" priority={priority && i < 4} />
                </div>
              </div>
            ) : (
              <div key={t.id} className="shrink-0 basis-[46%] snap-start sm:basis-[31%] md:basis-[23.6%] lg:basis-[19%] xl:basis-[15.8%]">
                <TitleCard title={t} progress={progress?.[t.id]} priority={priority && i < 6} />
              </div>
            ),
          )}
        </div>

        <ArrowButton dir={-1} hidden={state.atStart} onClick={() => page(-1)} />
        <ArrowButton dir={1} hidden={state.atEnd} onClick={() => page(1)} />
      </div>
    </section>
  );
}

function ArrowButton({ dir, hidden, onClick }: { dir: 1 | -1; hidden: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 1 ? "Show more titles" : "Show previous titles"}
      tabIndex={hidden ? -1 : 0}
      className={cx(
        "absolute inset-y-0 z-10 hidden w-[4%] items-center justify-center bg-black/50 text-white opacity-0 transition hover:bg-black/70 focus-visible:opacity-100 md:flex",
        dir === 1 ? "right-0 rounded-l" : "left-0 rounded-r",
        hidden ? "pointer-events-none" : "group-hover/row:opacity-100",
      )}
    >
      {dir === 1 ? <ChevronRightIcon className="h-8 w-8 transition hover:scale-125" /> : <ChevronLeftIcon className="h-8 w-8 transition hover:scale-125" />}
    </button>
  );
}

/** Big outlined rank numeral for Top 10 rows. */
function RankNumber({ rank }: { rank: number }) {
  return (
    <svg viewBox={rank === 10 ? "0 0 140 150" : "0 0 80 150"} className="h-full w-[48%] shrink-0" aria-label={`Number ${rank}`} role="img">
      <text
        x={rank === 10 ? 140 : 80}
        y="138"
        textAnchor="end"
        className="font-display"
        fontSize="150"
        fontWeight={900}
        letterSpacing={rank === 10 ? -14 : 0}
        fill="#141414"
        stroke="#595959"
        strokeWidth="4"
      >
        {rank}
      </text>
    </svg>
  );
}
