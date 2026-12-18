"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useMyList, useRatings } from "@/lib/store";
import { cx } from "@/lib/format";
import type { Title } from "@/lib/types";
import { CheckIcon, PlayIcon, PlusIcon, ThumbUpIcon } from "../icons";
import { useBrowse } from "./BrowseProvider";

export function watchHref(t: Title, episode?: number): string {
  return episode ? `/watch/${t.id}?e=${episode}` : `/watch/${t.id}`;
}

export function CircleButton({
  label,
  children,
  className,
  ...rest
}: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "grid shrink-0 place-items-center rounded-full border-2 border-white/50 bg-[#2a2a2a]/70 text-white transition hover:border-white focus-visible:border-white",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function PlayCircle({ title, className, onClick }: { title: Title; className?: string; onClick?: () => void }) {
  const { openTitle } = useBrowse();
  // Titles Reelhouse can't stream open their details (trailer + where to watch) instead.
  if (title.availability === "external") {
    return (
      <button
        type="button"
        onClick={() => {
          onClick?.();
          openTitle(title);
        }}
        aria-label={`${title.name}: trailer and where to watch`}
        title="Trailer and where to watch"
        className={cx("grid shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-white/80", className)}
      >
        <PlayIcon className="h-1/2 w-1/2 translate-x-[6%]" />
      </button>
    );
  }
  return (
    <Link
      href={watchHref(title)}
      onClick={onClick}
      aria-label={`Play ${title.name}`}
      className={cx("grid shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-white/80", className)}
    >
      <PlayIcon className="h-1/2 w-1/2 translate-x-[6%]" />
    </Link>
  );
}

export function MyListButton({ title, className }: { title: Title; className?: string }) {
  const { profile } = useBrowse();
  const { has, toggle } = useMyList(profile?.id);
  const inList = has(title.id);
  return (
    <CircleButton
      label={inList ? "Remove from My List" : "Add to My List"}
      aria-pressed={inList}
      onClick={() => toggle(title.id)}
      className={className}
    >
      {inList ? <CheckIcon className="h-[55%] w-[55%]" /> : <PlusIcon className="h-[55%] w-[55%]" />}
    </CircleButton>
  );
}

export function RateButton({ title, className }: { title: Title; className?: string }) {
  const { profile } = useBrowse();
  const { ratings, rate } = useRatings(profile?.id);
  const liked = ratings[title.id] === "up";
  return (
    <CircleButton
      label={liked ? "Rated: I like this" : "I like this"}
      aria-pressed={liked}
      onClick={() => rate(title.id, "up")}
      className={className}
    >
      <ThumbUpIcon filled={liked} className="h-[50%] w-[50%]" />
    </CircleButton>
  );
}
