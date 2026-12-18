"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Profile, WatchProgress } from "./types";

/**
 * Tiny localStorage-backed store. Everything is per browser; there is no
 * account system. Hooks use useSyncExternalStore so server HTML and the first
 * client render agree (the server snapshot is always the empty value).
 */

const PREFIX = "reelhouse:";
const EVENT = "reelhouse-store";

const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREFIX + key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

function write<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private mode or quota: keep going without persistence.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** True once the component has hydrated; false during SSR and the hydration render. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
const noopSubscribe = () => () => {};

function useStored<T>(key: string | null, fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => (key ? read(key, fallback) : fallback),
    () => fallback,
  );
}

/* ---------- Profiles ---------- */

export const DEFAULT_PROFILES: Profile[] = [
  { id: "p1", name: "Alex", avatar: 0, kids: false },
  { id: "p2", name: "Sam", avatar: 1, kids: false },
  { id: "p3", name: "Jordan", avatar: 2, kids: false },
  { id: "kids", name: "Kids", avatar: 3, kids: true },
];

const EMPTY_PROFILES: Profile[] = [];

export function getProfiles(): Profile[] {
  return read<Profile[] | null>("profiles", null) ?? DEFAULT_PROFILES;
}

export function useProfiles(): Profile[] {
  const stored = useStored<Profile[] | null>("profiles", null);
  const hydrated = useHydrated();
  if (!hydrated) return EMPTY_PROFILES;
  return stored ?? DEFAULT_PROFILES;
}

export function saveProfiles(profiles: Profile[]): void {
  write("profiles", profiles);
}

export function useActiveProfile(): Profile | null {
  const id = useStored<string | null>("active-profile", null);
  const profiles = useProfiles();
  return profiles.find((p) => p.id === id) ?? null;
}

export function setActiveProfile(id: string | null): void {
  if (id) seedDemoProgress(id);
  write("active-profile", id);
}

/* ---------- My List ---------- */

const EMPTY_LIST: string[] = [];

export function useMyList(profileId: string | undefined) {
  const list = useStored<string[]>(profileId ? `list:${profileId}` : null, EMPTY_LIST);
  const toggle = useCallback(
    (titleId: string) => {
      if (!profileId) return;
      const current = read<string[]>(`list:${profileId}`, []);
      write(
        `list:${profileId}`,
        current.includes(titleId) ? current.filter((x) => x !== titleId) : [titleId, ...current],
      );
    },
    [profileId],
  );
  return { list, toggle, has: (id: string) => list.includes(id) };
}

/* ---------- Ratings ---------- */

export type Rating = "up" | "down" | "love";
const EMPTY_RATINGS: Record<string, Rating> = {};

export function useRatings(profileId: string | undefined) {
  const ratings = useStored<Record<string, Rating>>(profileId ? `ratings:${profileId}` : null, EMPTY_RATINGS);
  const rate = useCallback(
    (titleId: string, rating: Rating) => {
      if (!profileId) return;
      const current = { ...read<Record<string, Rating>>(`ratings:${profileId}`, {}) };
      if (current[titleId] === rating) delete current[titleId];
      else current[titleId] = rating;
      write(`ratings:${profileId}`, current);
    },
    [profileId],
  );
  return { ratings, rate };
}

/* ---------- Watch progress ---------- */

const EMPTY_PROGRESS: Record<string, WatchProgress> = {};

export function useProgress(profileId: string | undefined): Record<string, WatchProgress> {
  return useStored(profileId ? `progress:${profileId}` : null, EMPTY_PROGRESS);
}

export function getProgress(profileId: string, titleId: string): WatchProgress | undefined {
  return read<Record<string, WatchProgress>>(`progress:${profileId}`, {})[titleId];
}

export function saveProgress(profileId: string, titleId: string, p: Omit<WatchProgress, "at">): void {
  const all = { ...read<Record<string, WatchProgress>>(`progress:${profileId}`, {}) };
  // Within the last 30 seconds counts as finished: drop it from Continue Watching.
  if (p.d > 0 && p.d - p.t < 30) delete all[titleId];
  else if (p.t > 5) all[titleId] = { ...p, at: Date.now() };
  write(`progress:${profileId}`, all);
}

/** Give a brand-new profile a couple of half-watched titles so the row isn't empty. */
function seedDemoProgress(profileId: string): void {
  if (read<boolean>(`seeded:${profileId}`, false)) return;
  const kids = getProfiles().find((p) => p.id === profileId)?.kids;
  const now = Date.now();
  const seed: Record<string, WatchProgress> = kids
    ? { "big-buck-bunny": { t: 240, d: 635, at: now - 3600e3 } }
    : {
        "tears-of-steel": { t: 310, d: 734, at: now - 3600e3 },
        "lantern-keepers": { t: 140, d: 734, at: now - 7200e3, episode: 2 },
        "big-buck-bunny": { t: 420, d: 635, at: now - 86400e3 },
      };
  write(`progress:${profileId}`, { ...seed, ...read(`progress:${profileId}`, {}) });
  write(`seeded:${profileId}`, true);
}
