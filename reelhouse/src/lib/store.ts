"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Account, Profile, Rating, Recommendation, WatchProgress } from "./types";

/**
 * Client state backed by the API. The account, profiles and each profile's
 * library (watchlist, ratings, progress, history) live in the database; this
 * module keeps a copy in memory, updates it optimistically and syncs writes.
 * The chosen profile is remembered per device, like a TV app.
 */

export type { Rating };

interface Library {
  watchlist: string[];
  ratings: Record<string, Rating>;
  progress: Record<string, WatchProgress>;
  history: { titleId: string; episode: number | null; watchedAt: number; finished: boolean }[];
}

interface Recs {
  items: Recommendation[];
  because?: { titleId: string; items: string[] };
}

interface State {
  status: "loading" | "signed-out" | "ready" | "error";
  account: Account | null;
  profiles: Profile[];
  activeProfileId: string | null;
  libraries: Record<string, Library>;
  recs: Record<string, Recs>;
}

let state: State = { status: "loading", account: null, profiles: [], activeProfileId: null, libraries: {}, recs: {} };
const listeners = new Set<() => void>();
let started = false;

function set(patch: Partial<State> | ((s: State) => Partial<State>)): void {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
  for (const l of listeners) l();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  if (!started) {
    started = true;
    void refreshSession();
  }
  return () => listeners.delete(onChange);
}

const SERVER_STATE: State = { status: "loading", account: null, profiles: [], activeProfileId: null, libraries: {}, recs: {} };

function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(SERVER_STATE),
  );
}

/* ---------- API ---------- */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    credentials: "same-origin",
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401 && state.account) set({ status: "signed-out", account: null, profiles: [], libraries: {}, recs: {} });
    throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  }
  return body;
}

const activeKey = (accountId: string) => `reelhouse:active-profile:${accountId}`;

function rememberedProfile(account: Account, profiles: Profile[]): string | null {
  try {
    const id = window.localStorage.getItem(activeKey(account.id));
    return profiles.some((p) => p.id === id) ? id : null;
  } catch {
    return null;
  }
}

async function refreshSession(): Promise<void> {
  try {
    const { account, profiles } = await api<{ account: Account | null; profiles: Profile[] }>("/api/auth/me");
    if (!account) return set({ status: "signed-out", account: null, profiles: [] });
    const activeProfileId = rememberedProfile(account, profiles);
    set({ status: "ready", account, profiles, activeProfileId });
    if (activeProfileId) void loadLibrary(activeProfileId);
  } catch {
    set({ status: "error" });
  }
}

/* ---------- Account ---------- */

export function useAuth() {
  const status = useStore((s) => s.status);
  const account = useStore((s) => s.account);
  return { status, account };
}

export async function signUp(email: string, password: string): Promise<void> {
  const { account, profiles } = await api<{ account: Account; profiles: Profile[] }>("/api/auth/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  set({ status: "ready", account, profiles, activeProfileId: null, libraries: {}, recs: {} });
}

export async function signIn(email: string, password: string): Promise<void> {
  const { account, profiles } = await api<{ account: Account; profiles: Profile[] }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  set({ status: "ready", account, profiles, activeProfileId: null, libraries: {}, recs: {} });
}

export async function signOut(): Promise<void> {
  await api("/api/auth/logout", { method: "POST" }).catch(() => {});
  set({ status: "signed-out", account: null, profiles: [], activeProfileId: null, libraries: {}, recs: {} });
}

export function retrySession(): void {
  set({ status: "loading" });
  void refreshSession();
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

/* ---------- Profiles ---------- */

export function useProfiles(): Profile[] {
  return useStore((s) => s.profiles);
}

/** Save the whole profile list (add, edit, delete). Resolves with the saved list. */
export async function saveProfiles(profiles: Profile[]): Promise<Profile[]> {
  const previous = state.profiles;
  set({ profiles });
  try {
    const res = await api<{ profiles: Profile[] }>("/api/profiles", { method: "PUT", body: JSON.stringify({ profiles }) });
    set((s) => ({ profiles: res.profiles, activeProfileId: res.profiles.some((p) => p.id === s.activeProfileId) ? s.activeProfileId : null }));
    return res.profiles;
  } catch (err) {
    set({ profiles: previous });
    throw err;
  }
}

export function useActiveProfile(): Profile | null {
  return useStore((s) => s.profiles.find((p) => p.id === s.activeProfileId) ?? null);
}

export function setActiveProfile(id: string | null): void {
  if (state.account) {
    try {
      if (id) window.localStorage.setItem(activeKey(state.account.id), id);
      else window.localStorage.removeItem(activeKey(state.account.id));
    } catch {}
  }
  set({ activeProfileId: id });
  if (id) void loadLibrary(id);
}

/* ---------- Library ---------- */

const EMPTY_LIBRARY: Library = { watchlist: [], ratings: {}, progress: {}, history: [] };
const loading = new Map<string, Promise<Library>>();

/** Load a profile's library once (shared promise). The player awaits this to resume. */
export function loadLibrary(profileId: string, force = false): Promise<Library> {
  if (!force && state.libraries[profileId]) return Promise.resolve(state.libraries[profileId]);
  const pending = loading.get(profileId);
  if (pending && !force) return pending;
  const p = api<Library>(`/api/profiles/${profileId}/library`)
    .then((lib) => {
      set((s) => ({ libraries: { ...s.libraries, [profileId]: lib } }));
      void loadRecommendations(profileId);
      return lib;
    })
    .catch(() => EMPTY_LIBRARY)
    .finally(() => loading.delete(profileId));
  loading.set(profileId, p);
  return p;
}

function patchLibrary(profileId: string, fn: (lib: Library) => Library): void {
  set((s) => ({ libraries: { ...s.libraries, [profileId]: fn(s.libraries[profileId] ?? EMPTY_LIBRARY) } }));
}

export function useLibraryLoaded(profileId: string | undefined): boolean {
  return useStore((s) => (profileId ? Boolean(s.libraries[profileId]) : false));
}

const EMPTY_LIST: string[] = [];

export function useMyList(profileId: string | undefined) {
  const list = useStore((s) => (profileId ? (s.libraries[profileId]?.watchlist ?? EMPTY_LIST) : EMPTY_LIST));
  const toggle = useCallback(
    (titleId: string) => {
      if (!profileId) return;
      const had = (state.libraries[profileId]?.watchlist ?? []).includes(titleId);
      const apply = (add: boolean) =>
        patchLibrary(profileId, (lib) => ({ ...lib, watchlist: add ? [titleId, ...lib.watchlist.filter((x) => x !== titleId)] : lib.watchlist.filter((x) => x !== titleId) }));
      apply(!had);
      api<{ inList: boolean }>(`/api/profiles/${profileId}/watchlist`, { method: "POST", body: JSON.stringify({ titleId }) })
        .then((r) => {
          apply(r.inList);
          void loadRecommendations(profileId);
        })
        .catch(() => apply(had));
    },
    [profileId],
  );
  return { list, toggle, has: (id: string) => list.includes(id) };
}

const EMPTY_RATINGS: Record<string, Rating> = {};

export function useRatings(profileId: string | undefined) {
  const ratings = useStore((s) => (profileId ? (s.libraries[profileId]?.ratings ?? EMPTY_RATINGS) : EMPTY_RATINGS));
  const rate = useCallback(
    (titleId: string, rating: Rating) => {
      if (!profileId) return;
      const before = state.libraries[profileId]?.ratings[titleId];
      const next = before === rating ? null : rating;
      const apply = (r: Rating | null | undefined) =>
        patchLibrary(profileId, (lib) => {
          const ratings = { ...lib.ratings };
          if (r) ratings[titleId] = r;
          else delete ratings[titleId];
          return { ...lib, ratings };
        });
      apply(next);
      api(`/api/profiles/${profileId}/ratings`, { method: "POST", body: JSON.stringify({ titleId, rating: next }) })
        .then(() => loadRecommendations(profileId))
        .catch(() => apply(before));
    },
    [profileId],
  );
  return { ratings, rate };
}

const EMPTY_PROGRESS: Record<string, WatchProgress> = {};

export function useProgress(profileId: string | undefined): Record<string, WatchProgress> {
  return useStore((s) => (profileId ? (s.libraries[profileId]?.progress ?? EMPTY_PROGRESS) : EMPTY_PROGRESS));
}

export function getProgress(profileId: string, titleId: string): WatchProgress | undefined {
  return state.libraries[profileId]?.progress[titleId];
}

/**
 * Save the playback position locally and on the server. `beacon` uses
 * sendBeacon so the last position survives the tab closing.
 */
export function saveProgress(profileId: string, titleId: string, p: Omit<WatchProgress, "at">, { beacon = false } = {}): void {
  patchLibrary(profileId, (lib) => {
    const progress = { ...lib.progress };
    if (p.d > 0 && p.d - p.t < 30) delete progress[titleId];
    else if (p.t > 5) progress[titleId] = { ...p, at: Date.now() };
    return { ...lib, progress };
  });
  const url = `/api/profiles/${profileId}/progress`;
  const body = JSON.stringify({ titleId, t: p.t, d: p.d, episode: p.episode });
  if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }));
    return;
  }
  fetch(url, { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
}

/* ---------- Recommendations ---------- */

const EMPTY_RECS: Recs = { items: [] };

async function loadRecommendations(profileId: string): Promise<void> {
  try {
    const recs = await api<Recs>(`/api/profiles/${profileId}/recommendations`);
    set((s) => ({ recs: { ...s.recs, [profileId]: recs } }));
  } catch {}
}

export function useRecommendations(profileId: string | undefined): Recs {
  return useStore((s) => (profileId ? (s.recs[profileId] ?? EMPTY_RECS) : EMPTY_RECS));
}

/** Personal match score for a title, if there's enough signal to compute one. */
export function useMatch(profileId: string | undefined, titleId: string): number | undefined {
  return useStore((s) => (profileId ? s.recs[profileId]?.items.find((r) => r.titleId === titleId)?.match : undefined));
}

/** Refresh recommendations after watching (called when the player closes). */
export function refreshLibrary(profileId: string): void {
  void loadLibrary(profileId, true);
}
