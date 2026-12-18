"use client";

import type Hls from "hls.js";
import type { PlaybackSource } from "./types";

export interface QualityLevel {
  index: number;
  height: number;
}

export interface MediaTrack {
  index: number;
  lang?: string;
  name?: string;
}

export interface EngineEvents {
  onLevels?: (levels: QualityLevel[]) => void;
  onLevelSwitched?: (height: number | null) => void;
  onAudioTracks?: (tracks: MediaTrack[], current: number) => void;
  onTextTracks?: (tracks: MediaTrack[]) => void;
  onFatalError?: (message: string) => void;
}

export interface AttachOptions extends EngineEvents {
  startPosition?: number;
  /** Previews: start on a low rendition, keep a short buffer, skip subtitles. */
  preview?: boolean;
}

/** What the player can control, whatever the engine underneath. */
export interface Engine {
  /** -1 = automatic. */
  setLevel(index: number): void;
  setAudioTrack(index: number): void;
  /** -1 = off. */
  setTextTrack(index: number): void;
  destroy(): void;
}

const hasMse = () =>
  typeof window !== "undefined" && ("MediaSource" in window || "ManagedMediaSource" in window || "WebKitMediaSource" in window);

/**
 * Point a <video> at a playback source: MP4 natively, HLS with hls.js (native
 * HLS only where Media Source isn't available, e.g. older iPhones) and DASH
 * with dash.js. Libraries load on demand.
 */
export function attachStream(video: HTMLVideoElement, source: PlaybackSource, opts: AttachOptions = {}): Engine {
  const nativeHls = video.canPlayType("application/vnd.apple.mpegurl") !== "";
  if (source.kind === "mp4" || (source.kind === "hls" && !hasMse() && nativeHls)) return attachNative(video, source, opts);
  if (source.kind === "dash") {
    if (!hasMse()) {
      opts.onFatalError?.("This browser can't play DASH video.");
      return noopEngine;
    }
    return attachDash(video, source, opts);
  }
  return attachHls(video, source, opts, nativeHls);
}

const noopEngine: Engine = { setLevel() {}, setAudioTrack() {}, setTextTrack() {}, destroy() {} };

/* ---------- Native (MP4, Safari HLS) ---------- */

function attachNative(video: HTMLVideoElement, source: PlaybackSource, opts: AttachOptions): Engine {
  const start = opts.startPosition ?? 0;
  const seekOnLoad = () => {
    if (start > 0 && video.duration && start < video.duration) video.currentTime = start;
  };
  const added: HTMLTrackElement[] = [];
  if (!opts.preview) {
    for (const sub of source.subtitles) {
      const el = document.createElement("track");
      el.kind = "subtitles";
      el.label = sub.label;
      el.srclang = sub.lang;
      el.src = sub.src;
      video.appendChild(el);
      added.push(el);
    }
  }
  const textTracks = () => Array.from(video.textTracks).filter((t) => t.kind === "subtitles" || t.kind === "captions");
  const reportTracks = () => opts.onTextTracks?.(textTracks().map((t, index) => ({ index, lang: t.language, name: t.label })));
  video.textTracks.addEventListener?.("addtrack", reportTracks);
  const onError = () => {
    const code = video.error?.code;
    if (!code || code === 1) return; // 1 = aborted by us
    opts.onFatalError?.(code === 4 ? "This video format isn't supported, or the file is unavailable." : "The video couldn't be loaded.");
  };
  video.addEventListener("error", onError);
  video.addEventListener("loadedmetadata", seekOnLoad, { once: true });
  video.src = source.src;
  video.load();
  reportTracks();

  return {
    setLevel() {},
    setAudioTrack() {},
    setTextTrack(index) {
      textTracks().forEach((t, i) => {
        t.mode = i === index ? "showing" : "disabled";
      });
    },
    destroy() {
      video.textTracks.removeEventListener?.("addtrack", reportTracks);
      video.removeEventListener("error", onError);
      video.removeEventListener("loadedmetadata", seekOnLoad);
      for (const el of added) el.remove();
      video.removeAttribute("src");
      video.load();
    },
  };
}

/* ---------- HLS (hls.js) ---------- */

function attachHls(video: HTMLVideoElement, source: PlaybackSource, opts: AttachOptions, nativeHls: boolean): Engine {
  let cancelled = false;
  let hls: Hls | null = null;
  let fallback: Engine | null = null;
  const start = opts.startPosition ?? 0;

  import("hls.js")
    .then(({ default: HlsCtor }) => {
      if (cancelled) return;
      if (!HlsCtor.isSupported()) {
        if (nativeHls) fallback = attachNative(video, source, opts);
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
      instance.on(HlsCtor.Events.MANIFEST_PARSED, (_e, data) => {
        opts.onLevels?.(
          data.levels
            .map((l, index) => ({ index, height: l.height }))
            .filter((l) => l.height > 0)
            .sort((a, b) => b.height - a.height),
        );
      });
      instance.on(HlsCtor.Events.LEVEL_SWITCHED, (_e, data) => opts.onLevelSwitched?.(instance.levels[data.level]?.height ?? null));
      instance.on(HlsCtor.Events.AUDIO_TRACKS_UPDATED, (_e, data) =>
        opts.onAudioTracks?.(data.audioTracks.map((t, index) => ({ index, lang: t.lang, name: t.name })), instance.audioTrack),
      );
      instance.on(HlsCtor.Events.SUBTITLE_TRACKS_UPDATED, (_e, data) =>
        opts.onTextTracks?.(data.subtitleTracks.map((t, index) => ({ index, lang: t.lang, name: t.name }))),
      );
      if (opts.preview) instance.subtitleDisplay = false;
      instance.loadSource(source.src);
      instance.attachMedia(video);
    })
    .catch(() => opts.onFatalError?.("Couldn't load the video player."));

  return {
    setLevel(index) {
      if (hls) hls.currentLevel = index;
    },
    setAudioTrack(index) {
      if (hls) hls.audioTrack = index;
    },
    setTextTrack(index) {
      if (fallback) return fallback.setTextTrack(index);
      if (!hls) return;
      hls.subtitleTrack = index;
      hls.subtitleDisplay = index >= 0;
    },
    destroy() {
      cancelled = true;
      fallback?.destroy();
      if (hls) {
        hls.destroy();
        hls = null;
      }
    },
  };
}

/* ---------- DASH (dash.js) ---------- */

type DashPlayer = import("dashjs").MediaPlayerClass;

function attachDash(video: HTMLVideoElement, source: PlaybackSource, opts: AttachOptions): Engine {
  let cancelled = false;
  let player: DashPlayer | null = null;
  const start = opts.startPosition ?? 0;

  import("dashjs")
    .then((dashjs) => {
      if (cancelled) return;
      const p = dashjs.MediaPlayer().create();
      player = p;
      p.updateSettings({
        debug: { logLevel: 2 as unknown as import("dashjs").LogLevel }, // warnings
        streaming: {
          buffer: { bufferTimeDefault: opts.preview ? 8 : 20 },
          abr: { limitBitrateByPortal: true, initialBitrate: opts.preview ? { video: 400 } : undefined },
          text: { defaultEnabled: false },
        },
      });
      p.on(dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => {
        const reps = p.getRepresentationsByType("video");
        opts.onLevels?.(
          reps
            .map((r, index) => ({ index, height: r.height }))
            .filter((l) => l.height > 0)
            .sort((a, b) => b.height - a.height),
        );
        const audio = p.getTracksFor("audio");
        const current = p.getCurrentTrackFor("audio");
        opts.onAudioTracks?.(
          audio.map((t, index) => ({ index, lang: t.lang ?? undefined, name: t.labels?.[0]?.text })),
          Math.max(0, audio.findIndex((t) => t === current)),
        );
        opts.onTextTracks?.(p.getTracksFor("text").map((t, index) => ({ index, lang: t.lang ?? undefined, name: t.labels?.[0]?.text })));
      });
      p.on(dashjs.MediaPlayer.events.QUALITY_CHANGE_RENDERED, (e) => {
        if (e.mediaType === "video") opts.onLevelSwitched?.(p.getCurrentRepresentationForType("video")?.height ?? null);
      });
      p.on(dashjs.MediaPlayer.events.ERROR, (e) => {
        const err = (e as { error?: { code?: number; message?: string } }).error;
        opts.onFatalError?.(`Playback failed${err?.message ? ` (${err.message})` : ""}.`);
      });
      p.initialize(video, source.src, true, start > 0 ? start : 0);
    })
    .catch(() => opts.onFatalError?.("Couldn't load the video player."));

  return {
    setLevel(index) {
      if (!player) return;
      player.updateSettings({ streaming: { abr: { autoSwitchBitrate: { video: index < 0 } } } });
      if (index >= 0) player.setRepresentationForTypeByIndex("video", index, true);
    },
    setAudioTrack(index) {
      const track = player?.getTracksFor("audio")[index];
      if (player && track) player.setCurrentTrack(track);
    },
    setTextTrack(index) {
      if (!player) return;
      player.enableText(index >= 0);
      if (index >= 0) player.setTextTrack(index);
    },
    destroy() {
      cancelled = true;
      if (player) {
        player.destroy();
        player = null;
      }
    },
  };
}
