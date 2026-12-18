"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { attachStream, type Engine, type MediaTrack } from "@/lib/attach-stream";
import { sourcesFor } from "@/lib/catalog";
import { cx, formatClock } from "@/lib/format";
import { loadLibrary, refreshLibrary, saveProgress, useActiveProfile } from "@/lib/store";
import type { Title } from "@/lib/types";
import {
  ArrowLeftIcon,
  Back10Icon,
  Forward10Icon,
  FullscreenIcon,
  GaugeIcon,
  NextEpisodeIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  SettingsIcon,
  SubtitlesIcon,
  VolumeIcon,
} from "../icons";

interface Props {
  title: Title;
  episode?: number;
}

interface Level {
  index: number;
  height: number;
}
interface TextTrack {
  index: number;
  label: string;
  lang?: string;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];
const HIDE_AFTER_MS = 3000;

export function VideoPlayer({ title, episode }: Props) {
  const router = useRouter();
  const profile = useActiveProfile();
  const epNumber = title.type === "series" ? (episode ?? 1) : undefined;
  const ep = title.episodes?.find((e) => e.number === epNumber);
  const nextEp = ep && title.episodes?.find((e) => e.number === ep.number + 1);
  const sources = sourcesFor(title, epNumber);
  // Sources are tried in order; a fatal error moves on to the next one.
  const [sourceIndex, setSourceIndex] = useState(0);
  const stream = sources[sourceIndex];

  const shell = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const engine = useRef<Engine | null>(null);
  /** Position to carry over when switching to a backup source. */
  const carryOver = useRef<number | null>(null);
  const subtitlePrefApplied = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(stream?.durationSec ?? 0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [error, setError] = useState<string | null>(stream ? null : "No authorised playback source is available for this title.");
  const [notice, setNotice] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [controls, setControls] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [menu, setMenu] = useState<null | "settings" | "subs">(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [level, setLevel] = useState(-1);
  const [activeHeight, setActiveHeight] = useState<number | null>(null);
  const [subs, setSubs] = useState<TextTrack[]>([]);
  const [sub, setSub] = useState(-1);
  const [audioTracks, setAudioTracks] = useState<TextTrack[]>([]);
  const [audio, setAudio] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [scrub, setScrub] = useState<number | null>(null);
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const profileId = profile?.id;
  const subtitleLangRef = useRef(profile?.prefs.subtitleLang ?? null);
  useEffect(() => {
    subtitleLangRef.current = profile?.prefs.subtitleLang ?? null;
  });
  const heading = ep ? `${title.name}` : title.name;
  const subheading = ep ? `E${ep.number} "${ep.name}"` : null;

  /* ---------- Source ---------- */

  useEffect(() => {
    const v = video.current;
    if (!v || !stream) return;
    let cancelled = false;
    setError(null);
    setEnded(false);
    setWaiting(true);

    (async () => {
      // Resume from the saved position: wait for the library on a direct page load.
      let resumeAt = 0;
      if (carryOver.current !== null) {
        resumeAt = carryOver.current;
        carryOver.current = null;
      } else if (profileId) {
        const saved = (await loadLibrary(profileId)).progress[title.id];
        if (cancelled) return;
        // "Play" on a series with no episode picked continues the episode in progress.
        if (title.type === "series" && episode === undefined && saved?.episode && saved.episode !== 1) {
          router.replace(`/watch/${title.id}?e=${saved.episode}`);
          return;
        }
        if (saved && saved.episode === epNumber && saved.t > 5 && saved.t < saved.d - 20) resumeAt = saved.t;
      }

      // Autoplay once the source is ready. If the browser blocks it (e.g. a
      // direct page load with sound), the big play button shows instead.
      v.autoplay = true;
      engine.current = attachStream(v, stream, {
        startPosition: resumeAt,
        onLevels: setLevels,
        onLevelSwitched: setActiveHeight,
        onAudioTracks: (tracks, current) => {
          setAudioTracks(trackLabels(tracks));
          setAudio(current);
        },
        onTextTracks: (tracks: MediaTrack[]) => {
          const labelled = trackLabels(tracks);
          setSubs(labelled);
          // Turn on the profile's preferred subtitles the first time tracks show up.
          const lang = subtitleLangRef.current?.toLowerCase();
          if (subtitlePrefApplied.current || !lang) return;
          const match = labelled.find((t) => t.lang?.toLowerCase().startsWith(lang));
          if (!match) return;
          subtitlePrefApplied.current = true;
          queueMicrotask(() => {
            engine.current?.setTextTrack(match.index);
            setSub(match.index);
          });
        },
        onFatalError: (message) => {
          if (cancelled) return;
          if (sourceIndex + 1 < sources.length) {
            // Try the next authorised source from where we were.
            carryOver.current = v.currentTime > 1 ? v.currentTime : resumeAt;
            setNotice(`${stream.providerName} didn't respond, so we switched to a backup source.`);
            setSourceIndex((i) => i + 1);
          } else {
            setError(message);
          }
        },
      });
    })();

    return () => {
      cancelled = true;
      setLevels([]);
      setSubs([]);
      setAudioTracks([]);
      setSub(-1);
      engine.current?.destroy();
      engine.current = null;
    };
    // `attempt` re-runs this to retry after an error.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, title.id, episode, profileId, attempt]);

  // Hide the "switched source" notice after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(id);
  }, [notice]);

  /* ---------- Progress saving ---------- */

  const persist = useCallback(
    (beacon = false) => {
      const v = video.current;
      if (!v || !profileId || !Number.isFinite(v.duration) || v.duration === 0 || v.currentTime === 0) return;
      saveProgress(profileId, title.id, { t: v.currentTime, d: v.duration, episode: epNumber }, { beacon });
    },
    [profileId, title.id, epNumber],
  );

  useEffect(() => {
    const id = setInterval(() => {
      if (video.current && !video.current.paused) persist();
    }, 10_000);
    const onHide = () => persist(true);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearInterval(id);
      window.removeEventListener("pagehide", onHide);
      persist();
    };
  }, [persist]);

  // Leaving the player: refresh Continue Watching and recommendations.
  useEffect(() => () => void (profileId && setTimeout(() => refreshLibrary(profileId), 500)), [profileId]);

  /* ---------- Controls visibility ---------- */

  const poke = useCallback(() => {
    setControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (video.current && !video.current.paused) {
        setControls(false);
        setMenu(null);
      }
    }, HIDE_AFTER_MS);
  }, []);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  /* ---------- Actions ---------- */

  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused || v.ended) {
      setEnded(false);
      v.play().catch(() => {});
    } else v.pause();
    poke();
  }, [poke]);

  const seekBy = useCallback(
    (d: number) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.min(Math.max(0, v.currentTime + d), v.duration || Infinity);
      poke();
    },
    [poke],
  );

  const setVol = useCallback((val: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.min(1, Math.max(0, val));
    v.muted = v.volume === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.5;
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = shell.current;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.(); // iPhone Safari
  }, []);

  const chooseSub = useCallback((index: number) => {
    subtitlePrefApplied.current = true;
    setSub(index);
    engine.current?.setTextTrack(index);
    setMenu(null);
  }, []);

  const chooseAudio = useCallback((index: number) => {
    setAudio(index);
    engine.current?.setAudioTrack(index);
    setMenu(null);
  }, []);

  const chooseLevel = useCallback((index: number) => {
    engine.current?.setLevel(index); // -1 = automatic
    setLevel(index);
    setMenu(null);
  }, []);

  const chooseSpeed = useCallback((s: number) => {
    if (video.current) video.current.playbackRate = s;
    setSpeed(s);
  }, []);

  const goBack = useCallback(() => {
    persist();
    if (window.history.length > 1) router.back();
    else router.push("/browse");
  }, [persist, router]);

  /* ---------- Keyboard ---------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" && (e.target as HTMLInputElement).type !== "range") return;
      const v = video.current;
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          toggle();
          break;
        case "ArrowLeft":
        case "j":
          e.preventDefault();
          seekBy(-10);
          break;
        case "ArrowRight":
        case "l":
          e.preventDefault();
          seekBy(10);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (v) setVol(v.volume + 0.1);
          poke();
          break;
        case "ArrowDown":
          e.preventDefault();
          if (v) setVol(v.volume - 0.1);
          poke();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "m":
          toggleMute();
          poke();
          break;
        case "c":
          if (subs.length) chooseSub(sub >= 0 ? -1 : 0);
          poke();
          break;
        case "Escape":
          if (menu) setMenu(null);
          else if (!document.fullscreenElement) goBack();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, seekBy, setVol, toggleFullscreen, toggleMute, chooseSub, subs.length, sub, menu, goBack, poke]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  /* ---------- Scrubbing ---------- */

  const bar = useRef<HTMLDivElement>(null);
  const ratioAt = (clientX: number) => {
    const r = bar.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };
  const onBarDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrub(ratioAt(e.clientX) * duration);
    poke();
  };
  const onBarMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const t = ratioAt(e.clientX) * duration;
    const r = bar.current?.getBoundingClientRect();
    setHover({ x: r ? e.clientX - r.left : 0, t });
    if (scrub !== null) setScrub(t);
    poke();
  };
  const onBarUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    const t = ratioAt(e.clientX) * duration;
    if (video.current) video.current.currentTime = t;
    setTime(t);
    setScrub(null);
  };

  const shown = scrub ?? time;
  const pct = duration ? (shown / duration) * 100 : 0;
  const bufPct = duration ? (buffered / duration) * 100 : 0;
  const showUi = controls || !playing || menu !== null || error !== null;

  return (
    <div
      ref={shell}
      className={cx("fixed inset-0 select-none bg-black", !showUi && "cursor-none")}
      onPointerMove={poke}
      onPointerDown={poke}
    >
      <video
        ref={video}
        playsInline
        className="absolute inset-0 h-full w-full"
        onClick={toggle}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setPlaying(true);
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setControls(true);
          persist();
        }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onLoadedData={() => setWaiting(false)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || stream?.durationSec || 0)}
        onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered;
          setBuffered(b.length ? b.end(b.length - 1) : 0);
        }}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onEnded={() => {
          setEnded(true);
          persist();
        }}
      />

      {/* Buffering spinner */}
      {waiting && !error && !ended && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-label="Loading">
          <span className="h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-[var(--color-ember)]" />
        </div>
      )}

      {/* Paused: big play button */}
      {!playing && !waiting && !ended && !error && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Play"
          className="absolute left-1/2 top-1/2 z-20 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/50 ring-2 ring-white/70 transition hover:scale-110 hover:bg-black/70"
        >
          <PlayIcon className="h-9 w-9 translate-x-0.5" />
        </button>
      )}

      {/* Error */}
      {error && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-black/80 p-6 text-center">
          <div>
            <p className="text-xl font-semibold">Something went wrong</p>
            <p className="mt-2 text-white/70">{error}</p>
            {stream && (
              <p className="mt-2 text-sm text-white/50">
                Source: {stream.providerName}
                {sources.length > 1 ? ` (tried ${sources.length} sources)` : ""}
              </p>
            )}
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSourceIndex(0);
                  setAttempt((a) => a + 1);
                }} className="rounded bg-white px-5 py-2 font-semibold text-black hover:bg-white/80">
                Try again
              </button>
              <button type="button" onClick={goBack} className="rounded border border-white/50 px-5 py-2 hover:border-white">
                Back to browse
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ended */}
      {ended && !error && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-black/70 p-6 text-center">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-white/60">Finished</p>
            <p className="mt-2 font-display text-4xl font-black uppercase">{title.name}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {nextEp && (
                <Link href={`/watch/${title.id}?e=${nextEp.number}`} replace className="flex items-center gap-2 rounded bg-white px-5 py-2 font-semibold text-black hover:bg-white/80">
                  <NextEpisodeIcon className="h-5 w-5" /> Next Episode
                </Link>
              )}
              <button type="button" onClick={toggle} className="flex items-center gap-2 rounded border border-white/50 px-5 py-2 hover:border-white">
                <ReplayIcon className="h-5 w-5" /> Watch again
              </button>
              <button type="button" onClick={goBack} className="rounded border border-white/50 px-5 py-2 hover:border-white">
                Back to browse
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="absolute left-1/2 top-20 z-40 -translate-x-1/2 rounded bg-black/85 px-4 py-2 text-sm shadow-lg">
          {notice}
        </div>
      )}

      {/* Top bar */}
      <div className={cx("absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/70 to-transparent p-4 transition-opacity duration-300 sm:p-6", showUi ? "opacity-100" : "pointer-events-none opacity-0")}>
        <button type="button" onClick={goBack} aria-label="Back to browse" className="rounded-full p-1 transition hover:scale-110">
          <ArrowLeftIcon className="h-8 w-8 sm:h-10 sm:w-10" />
        </button>
      </div>

      {/* Bottom controls */}
      <div
        className={cx(
          "absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16 transition-opacity duration-300 sm:px-8 sm:pb-6",
          showUi ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {/* Progress bar */}
        <div className="flex items-center gap-4">
          <div
            ref={bar}
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(shown)}
            aria-valuetext={`${formatClock(shown)} of ${formatClock(duration)}`}
            onPointerDown={onBarDown}
            onPointerMove={onBarMove}
            onPointerUp={onBarUp}
            onPointerLeave={() => setHover(null)}
            className="group relative flex h-5 flex-1 cursor-pointer touch-none items-center"
          >
            <div className="relative h-[3px] w-full bg-white/25 transition-[height] group-hover:h-[6px]">
              <div className="absolute inset-y-0 left-0 bg-white/40" style={{ width: `${bufPct}%` }} />
              <div className="absolute inset-y-0 left-0 bg-[var(--color-ember)]" style={{ width: `${pct}%` }} />
            </div>
            <span
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-[var(--color-ember)] transition group-hover:scale-100"
              style={{ left: `${pct}%` }}
            />
            {hover && (
              <span className="absolute bottom-6 -translate-x-1/2 rounded bg-black/90 px-2 py-0.5 text-xs tabular-nums" style={{ left: hover.x }}>
                {formatClock(hover.t)}
              </span>
            )}
          </div>
          <span className="w-16 text-right text-sm tabular-nums text-white/90">-{formatClock(Math.max(0, duration - shown))}</span>
        </div>

        {/* Buttons */}
        <div className="mt-2 flex items-center gap-3 sm:gap-6">
          <ControlButton label={playing ? "Pause (k)" : "Play (k)"} onClick={toggle}>
            {playing ? <PauseIcon className="h-8 w-8 sm:h-10 sm:w-10" /> : <PlayIcon className="h-8 w-8 sm:h-10 sm:w-10" />}
          </ControlButton>
          <ControlButton label="Back 10 seconds" onClick={() => seekBy(-10)}>
            <Back10Icon className="h-7 w-7 sm:h-9 sm:w-9" />
          </ControlButton>
          <ControlButton label="Forward 10 seconds" onClick={() => seekBy(10)}>
            <Forward10Icon className="h-7 w-7 sm:h-9 sm:w-9" />
          </ControlButton>
          <div className="group/vol hidden items-center gap-2 sm:flex">
            <ControlButton label={muted ? "Unmute (m)" : "Mute (m)"} onClick={toggleMute}>
              <VolumeIcon level={muted ? 0 : volume} className="h-8 w-8" />
            </ControlButton>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setVol(Number(e.target.value))}
              aria-label="Volume"
              className="w-0 accent-[var(--color-ember)] opacity-0 transition-all duration-200 group-hover/vol:w-24 group-hover/vol:opacity-100 focus:w-24 focus:opacity-100"
            />
          </div>

          <div className="min-w-0 flex-1 truncate text-center text-sm sm:text-lg">
            <span className="font-semibold">{heading}</span>
            {subheading && <span className="ml-2 text-white/70">{subheading}</span>}
          </div>

          {nextEp && (
            <Link href={`/watch/${title.id}?e=${nextEp.number}`} replace aria-label="Next episode" title="Next episode" className="transition hover:scale-110">
              <NextEpisodeIcon className="h-7 w-7 sm:h-8 sm:w-8" />
            </Link>
          )}

          <div className="relative">
            <ControlButton label={audioTracks.length > 1 ? "Audio and subtitles" : "Subtitles (c)"} onClick={() => setMenu(menu === "subs" ? null : "subs")} active={sub >= 0}>
              <SubtitlesIcon className="h-7 w-7 sm:h-8 sm:w-8" />
            </ControlButton>
            {menu === "subs" && (
              <Menu title={audioTracks.length > 1 ? "Audio & Subtitles" : "Subtitles"}>
                {audioTracks.length > 1 && (
                  <>
                    <li className="px-4 pb-1 pt-2 text-xs uppercase tracking-wider text-white/50">Audio</li>
                    {audioTracks.map((a) => (
                      <MenuItem key={`a${a.index}`} selected={audio === a.index} onClick={() => chooseAudio(a.index)}>
                        {a.label}
                      </MenuItem>
                    ))}
                    <li className="border-t border-white/10 px-4 pb-1 pt-2 text-xs uppercase tracking-wider text-white/50">Subtitles</li>
                  </>
                )}
                <MenuItem selected={sub === -1} onClick={() => chooseSub(-1)}>
                  Off
                </MenuItem>
                {subs.map((s) => (
                  <MenuItem key={s.index} selected={sub === s.index} onClick={() => chooseSub(s.index)}>
                    {s.label}
                  </MenuItem>
                ))}
                {subs.length === 0 && <li className="px-4 py-2 text-white/50">None for this video</li>}
              </Menu>
            )}
          </div>

          <div className="relative">
            <ControlButton label="Quality and speed" onClick={() => setMenu(menu === "settings" ? null : "settings")}>
              <SettingsIcon className="h-7 w-7 sm:h-8 sm:w-8" />
            </ControlButton>
            {menu === "settings" && (
              <Menu title="Playback">
                <li className="flex items-center gap-2 px-4 pb-1 pt-2 text-xs uppercase tracking-wider text-white/50">
                  <GaugeIcon className="h-4 w-4" /> Speed
                </li>
                <li className="flex flex-wrap gap-1 px-3 pb-3">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => chooseSpeed(s)}
                      className={cx("rounded px-2 py-1 text-sm", speed === s ? "bg-white text-black" : "bg-white/10 hover:bg-white/20")}
                    >
                      {s}x
                    </button>
                  ))}
                </li>
                <li className="border-t border-white/10 px-4 pb-1 pt-2 text-xs uppercase tracking-wider text-white/50">Quality</li>
                {stream && (
                  <li className="border-t border-white/10 px-4 py-2 text-xs text-white/50">
                    Streaming from {stream.providerName} ({stream.kind.toUpperCase()})
                  </li>
                )}
                {levels.length ? (
                  <>
                    <MenuItem selected={level === -1} onClick={() => chooseLevel(-1)}>
                      Auto{level === -1 && activeHeight ? ` (${activeHeight}p)` : ""}
                    </MenuItem>
                    {levels.map((l) => (
                      <MenuItem key={l.index} selected={level === l.index} onClick={() => chooseLevel(l.index)}>
                        {l.height}p{l.height >= 720 && <span className="ml-1.5 text-[10px] font-bold text-white/60">HD</span>}
                      </MenuItem>
                    ))}
                  </>
                ) : (
                  <li className="px-4 py-2 text-sm text-white/50">{stream?.kind === "mp4" ? "Single quality (archive MP4)" : "Chosen by your browser"}</li>
                )}
              </Menu>
            )}
          </div>

          <ControlButton label={fullscreen ? "Exit full screen (f)" : "Full screen (f)"} onClick={toggleFullscreen}>
            <FullscreenIcon exit={fullscreen} className="h-7 w-7 sm:h-8 sm:w-8" />
          </ControlButton>
        </div>
      </div>
    </div>
  );
}

/** "en" + "from webvtt" -> "English"; a second English track becomes "English (ttml)". */
function trackLabels(tracks: MediaTrack[]): TextTrack[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["en-AU"], { type: "language" });
  } catch {
    names = null;
  }
  const seen = new Map<string, number>();
  return tracks.map((t) => {
    const index = t.index;
    let base = t.name || `Track ${index + 1}`;
    // Unlabelled test-stream tracks are named after their format ("from webvtt", "ttml").
    const format = !t.lang && /\b(webvtt|ttml)\b/i.exec(base)?.[1];
    if (format) base = `Subtitles (${format.toUpperCase() === "WEBVTT" ? "WebVTT" : "TTML"})`;
    // Keep descriptive labels like "English (auto-generated)"; otherwise name the language.
    if (t.lang && !/\(.+\)/.test(base)) {
      try {
        base = names?.of(t.lang) ?? base;
      } catch {
        /* unknown language code: keep the name */
      }
    }
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { index, lang: t.lang, label: count > 1 && t.name ? `${base} (${t.name})` : base };
  });
}

function ControlButton({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cx("shrink-0 rounded transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-white", active && "text-[var(--color-ember)]")}
    >
      {children}
    </button>
  );
}

function Menu({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="absolute bottom-12 right-0 w-56 overflow-hidden rounded-md bg-[#262626]/95 py-1 shadow-2xl">
      <p className="px-4 py-2 text-sm font-semibold">{title}</p>
      <ul className="max-h-[50vh] overflow-y-auto">{children}</ul>
    </div>
  );
}

function MenuItem({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={cx("flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-white/10", selected && "font-semibold")}
      >
        <span className={cx("w-3 text-[var(--color-ember)]", !selected && "invisible")}>✓</span>
        {children}
      </button>
    </li>
  );
}
