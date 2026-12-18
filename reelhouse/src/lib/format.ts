import type { Title } from "./types";

export function formatRuntime(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** "1h 58m" for films, "6 Episodes" for series. */
export function lengthLabel(t: Title): string {
  if (t.type === "series") {
    const n = t.episodes?.length ?? 0;
    return n ? `${n} Episode${n === 1 ? "" : "s"}` : "Series";
  }
  return t.runtimeMin ? formatRuntime(t.runtimeMin) : "Film";
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
