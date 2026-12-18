"use client";

import type Hls from "hls.js";
import type { Stream } from "./types";

export interface AttachOptions {
  startPosition?: number;
  /** Previews: start on a low rendition and cap to the element size. */
  preview?: boolean;
  onHls?: (hls: Hls, HlsCtor: typeof Hls) => void;
  onFatalError?: (message: string) => void;
}

/**
 * Point a <video> at an MP4 or HLS stream. Uses native HLS where the browser
 * has it (Safari, iOS) and hls.js (loaded on demand) everywhere else.
 * Returns a cleanup function.
 */
export function attachStream(video: HTMLVideoElement, stream: Stream, opts: AttachOptions = {}): () => void {
  let cancelled = false;
  let hls: Hls | null = null;
  const start = opts.startPosition ?? 0;

  const seekOnLoad = () => {
    if (start > 0 && video.duration && start < video.duration) video.currentTime = start;
  };

  const playNatively = () => {
    video.addEventListener("loadedmetadata", seekOnLoad, { once: true });
    video.src = stream.src;
    video.load();
  };

  // Prefer hls.js wherever Media Source Extensions exist: it gives quality
  // levels and subtitles everywhere. Some desktop browsers now claim native
  // HLS support but play fewer stream types, so native is the fallback
  // (older iPhones without MSE).
  const hasMse =
    typeof window !== "undefined" &&
    ("MediaSource" in window || "ManagedMediaSource" in window || "WebKitMediaSource" in window);
  const nativeHls = video.canPlayType("application/vnd.apple.mpegurl") !== "";

  if (stream.kind === "mp4" || (!hasMse && nativeHls)) {
    playNatively();
  } else {
    import("hls.js").then(({ default: HlsCtor }) => {
      if (cancelled) return;
      if (!HlsCtor.isSupported()) {
        if (nativeHls) playNatively();
        else opts.onFatalError?.("This browser can't play HLS video.");
        return;
      }
      const instance = new HlsCtor({
        startPosition: start > 0 ? start : -1,
        capLevelToPlayerSize: true,
        startLevel: opts.preview ? 0 : -1,
        maxBufferLength: opts.preview ? 10 : 30,
        enableWorker: true,
      });
      hls = instance;
      let mediaRecoveries = 0;
      let networkRetries = 0;
      instance.on(HlsCtor.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        if (data.type === HlsCtor.ErrorTypes.NETWORK_ERROR && networkRetries < 3) {
          networkRetries += 1;
          instance.startLoad();
        } else if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR && mediaRecoveries < 2) {
          mediaRecoveries += 1;
          instance.recoverMediaError();
        } else {
          opts.onFatalError?.(`Playback failed (${data.details}).`);
          instance.destroy();
          hls = null;
        }
      });
      instance.loadSource(stream.src);
      instance.attachMedia(video);
      opts.onHls?.(instance, HlsCtor);
    }).catch(() => opts.onFatalError?.("Couldn't load the video player."));
  }

  return () => {
    cancelled = true;
    video.removeEventListener("loadedmetadata", seekOnLoad);
    if (hls) {
      hls.destroy();
      hls = null;
    } else {
      video.removeAttribute("src");
      video.load();
    }
  };
}
