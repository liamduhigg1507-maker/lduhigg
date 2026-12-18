"use client";

import { useEffect, useRef, useState } from "react";
import { attachStream } from "@/lib/attach-stream";
import { getStream } from "@/lib/catalog";
import { cx } from "@/lib/format";
import type { Title } from "@/lib/types";

interface Props {
  title: Title;
  delayMs: number;
  /** Stop and fade back to the still after this many seconds. */
  maxSeconds?: number;
  muted: boolean;
  className?: string;
  onPlayingChange?: (playing: boolean) => void;
}

function previewsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !conn?.saveData;
}

/**
 * A muted, silent-by-default trailer that fades in over the artwork after a
 * short delay. Skipped for reduced-motion and data-saver users.
 */
export function AutoPreview({ title, delayMs, maxSeconds = 45, muted, className, onPlayingChange }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const onChange = useRef(onPlayingChange);
  useEffect(() => {
    onChange.current = onPlayingChange;
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !previewsAllowed()) return;
    let detach: (() => void) | null = null;
    let stopTimer: ReturnType<typeof setTimeout> | undefined;

    const show = (on: boolean) => {
      setVisible(on);
      onChange.current?.(on);
    };
    const stop = () => {
      show(false);
      video.pause();
    };
    const onPlaying = () => {
      show(true);
      clearTimeout(stopTimer);
      stopTimer = setTimeout(stop, maxSeconds * 1000);
    };

    const startTimer = setTimeout(() => {
      video.addEventListener("playing", onPlaying, { once: true });
      video.addEventListener("ended", stop);
      // Muted autoplay starts as soon as the source is ready; if the browser
      // blocks it, the still simply stays on screen.
      video.autoplay = true;
      detach = attachStream(video, getStream(title.streamId), { startPosition: title.previewStart, preview: true });
    }, delayMs);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(stopTimer);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", stop);
      detach?.();
      onChange.current?.(false);
    };
  }, [title.streamId, title.previewStart, delayMs, maxSeconds]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  return (
    <video
      ref={videoRef}
      muted
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      className={cx(
        "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
        visible ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
