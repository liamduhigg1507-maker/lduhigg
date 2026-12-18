import { randomUUID } from "node:crypto";
import type { Profile, ProfilePrefs, Rating, WatchProgress } from "@/lib/types";
import { db } from "./db";

export const DEFAULT_PREFS: ProfilePrefs = { autoplayPreviews: true, subtitleLang: null, audioLang: null };
export const MAX_PROFILES = 5;

interface ProfileRow {
  id: string;
  user_id: string;
  name: string;
  avatar: number;
  kids: number;
  prefs: string;
}

function toProfile(r: ProfileRow): Profile {
  let prefs: Partial<ProfilePrefs> = {};
  try {
    prefs = JSON.parse(r.prefs) as Partial<ProfilePrefs>;
  } catch {}
  return { id: r.id, name: r.name, avatar: r.avatar, kids: r.kids === 1, prefs: { ...DEFAULT_PREFS, ...prefs } };
}

export function listProfiles(userId: string): Profile[] {
  const rows = db().prepare("SELECT * FROM profiles WHERE user_id = ? ORDER BY position, rowid").all(userId) as ProfileRow[];
  return rows.map(toProfile);
}

/** New accounts start with one profile named after the email, plus a Kids profile. */
export function createDefaultProfiles(userId: string, email: string): void {
  const name = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 20) || "Me";
  const insert = db().prepare("INSERT INTO profiles (id, user_id, name, avatar, kids, position, prefs) VALUES (?, ?, ?, ?, ?, ?, ?)");
  insert.run(randomUUID(), userId, name, 0, 0, 0, JSON.stringify(DEFAULT_PREFS));
  insert.run(randomUUID(), userId, "Kids", 3, 1, 1, JSON.stringify(DEFAULT_PREFS));
}

export function sanitiseProfile(input: unknown): Omit<Profile, "id"> & { id?: string } | string {
  if (!input || typeof input !== "object") return "Bad profile";
  const p = input as Record<string, unknown>;
  const name = typeof p.name === "string" ? p.name.trim().slice(0, 20) : "";
  if (!name) return "Every profile needs a name.";
  const avatar = Number.isInteger(p.avatar) ? Math.min(Math.max(Number(p.avatar), 0), 5) : 0;
  const prefsIn = (p.prefs ?? {}) as Partial<ProfilePrefs>;
  const lang = (v: unknown) => (typeof v === "string" && /^[a-z]{2,3}(-[A-Za-z0-9]+)?$/.test(v) ? v : null);
  return {
    id: typeof p.id === "string" ? p.id : undefined,
    name,
    avatar,
    kids: p.kids === true,
    prefs: {
      autoplayPreviews: prefsIn.autoplayPreviews !== false,
      subtitleLang: lang(prefsIn.subtitleLang),
      audioLang: lang(prefsIn.audioLang),
    },
  };
}

/** Replace the account's profiles with this list: update, add and delete to match. */
export function saveProfiles(userId: string, input: unknown[]): Profile[] | string {
  if (!Array.isArray(input) || input.length === 0) return "Keep at least one profile.";
  if (input.length > MAX_PROFILES) return `You can have up to ${MAX_PROFILES} profiles.`;
  const clean = input.map(sanitiseProfile);
  const bad = clean.find((c) => typeof c === "string");
  if (bad) return bad as string;
  const existing = new Set(listProfiles(userId).map((p) => p.id));
  const conn = db();
  conn.transaction(() => {
    const keep: string[] = [];
    (clean as (Omit<Profile, "id"> & { id?: string })[]).forEach((p, position) => {
      if (p.id && existing.has(p.id)) {
        conn.prepare("UPDATE profiles SET name = ?, avatar = ?, kids = ?, position = ?, prefs = ? WHERE id = ? AND user_id = ?").run(p.name, p.avatar, p.kids ? 1 : 0, position, JSON.stringify(p.prefs), p.id, userId);
        keep.push(p.id);
      } else {
        const id = randomUUID();
        conn.prepare("INSERT INTO profiles (id, user_id, name, avatar, kids, position, prefs) VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, userId, p.name, p.avatar, p.kids ? 1 : 0, position, JSON.stringify(p.prefs));
        keep.push(id);
      }
    });
    for (const id of existing) if (!keep.includes(id)) conn.prepare("DELETE FROM profiles WHERE id = ? AND user_id = ?").run(id, userId);
  })();
  return listProfiles(userId);
}

/** The profile if it belongs to the user. */
export function ownedProfile(userId: string, profileId: string): Profile | null {
  const row = db().prepare("SELECT * FROM profiles WHERE id = ? AND user_id = ?").get(profileId, userId) as ProfileRow | undefined;
  return row ? toProfile(row) : null;
}

export interface Library {
  watchlist: string[];
  ratings: Record<string, Rating>;
  progress: Record<string, WatchProgress>;
  /** Titles watched, most recent first (for recommendations and history). */
  history: { titleId: string; episode: number | null; watchedAt: number; finished: boolean }[];
}

export function getLibrary(profileId: string): Library {
  const conn = db();
  const watchlist = (conn.prepare("SELECT title_id FROM watchlist WHERE profile_id = ? ORDER BY added_at DESC").all(profileId) as { title_id: string }[]).map((r) => r.title_id);
  const ratings = Object.fromEntries(
    (conn.prepare("SELECT title_id, rating FROM ratings WHERE profile_id = ?").all(profileId) as { title_id: string; rating: Rating }[]).map((r) => [r.title_id, r.rating]),
  );
  const progress = Object.fromEntries(
    (conn.prepare("SELECT title_id, episode, position, duration, updated_at FROM progress WHERE profile_id = ?").all(profileId) as {
      title_id: string;
      episode: number | null;
      position: number;
      duration: number;
      updated_at: number;
    }[]).map((r) => [r.title_id, { t: r.position, d: r.duration, at: r.updated_at, ...(r.episode ? { episode: r.episode } : {}) }]),
  );
  const history = (
    conn.prepare("SELECT title_id, episode, watched_at, finished FROM history WHERE profile_id = ? ORDER BY watched_at DESC LIMIT 200").all(profileId) as {
      title_id: string;
      episode: number | null;
      watched_at: number;
      finished: number;
    }[]
  ).map((r) => ({ titleId: r.title_id, episode: r.episode, watchedAt: r.watched_at, finished: r.finished === 1 }));
  return { watchlist, ratings, progress, history };
}

export function toggleWatchlist(profileId: string, titleId: string): boolean {
  const conn = db();
  const has = conn.prepare("SELECT 1 FROM watchlist WHERE profile_id = ? AND title_id = ?").get(profileId, titleId);
  if (has) conn.prepare("DELETE FROM watchlist WHERE profile_id = ? AND title_id = ?").run(profileId, titleId);
  else conn.prepare("INSERT INTO watchlist (profile_id, title_id, added_at) VALUES (?, ?, ?)").run(profileId, titleId, Date.now());
  return !has;
}

export function setRating(profileId: string, titleId: string, rating: Rating | null): void {
  if (rating) {
    db()
      .prepare("INSERT INTO ratings (profile_id, title_id, rating, rated_at) VALUES (?, ?, ?, ?) ON CONFLICT(profile_id, title_id) DO UPDATE SET rating = excluded.rating, rated_at = excluded.rated_at")
      .run(profileId, titleId, rating, Date.now());
  } else {
    db().prepare("DELETE FROM ratings WHERE profile_id = ? AND title_id = ?").run(profileId, titleId);
  }
}

const SESSION_GAP = 6 * 3600_000;

/**
 * Save the playback position. Within 30 seconds of the end counts as finished:
 * the title leaves Continue Watching and history records it as watched.
 */
export function saveProgress(profileId: string, titleId: string, p: { t: number; d: number; episode?: number }): void {
  const conn = db();
  const now = Date.now();
  const episode = p.episode ?? null;
  const finished = p.d > 0 && p.d - p.t < 30;
  conn.transaction(() => {
    if (finished) conn.prepare("DELETE FROM progress WHERE profile_id = ? AND title_id = ?").run(profileId, titleId);
    else if (p.t > 5)
      conn
        .prepare(
          `INSERT INTO progress (profile_id, title_id, episode, position, duration, updated_at) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(profile_id, title_id) DO UPDATE SET episode = excluded.episode, position = excluded.position, duration = excluded.duration, updated_at = excluded.updated_at`,
        )
        .run(profileId, titleId, episode, p.t, p.d, now);
    if (p.t <= 5 && !finished) return;
    const last = conn
      .prepare("SELECT id, watched_at FROM history WHERE profile_id = ? AND title_id = ? AND episode IS ? ORDER BY watched_at DESC LIMIT 1")
      .get(profileId, titleId, episode) as { id: number; watched_at: number } | undefined;
    if (last && now - last.watched_at < SESSION_GAP) {
      conn.prepare("UPDATE history SET watched_at = ?, finished = MAX(finished, ?) WHERE id = ?").run(now, finished ? 1 : 0, last.id);
    } else {
      conn.prepare("INSERT INTO history (profile_id, title_id, episode, started_at, watched_at, finished) VALUES (?, ?, ?, ?, ?, ?)").run(profileId, titleId, episode, now, now, finished ? 1 : 0);
    }
  })();
}

/** Titles most watched on Reelhouse in the last week, across every profile. */
export function trendingTitleIds(limit = 12): { titleId: string; viewers: number }[] {
  return (
    db()
      .prepare("SELECT title_id, COUNT(DISTINCT profile_id) AS viewers FROM history WHERE watched_at > ? GROUP BY title_id ORDER BY viewers DESC, MAX(watched_at) DESC LIMIT ?")
      .all(Date.now() - 7 * 86400_000, limit) as { title_id: string; viewers: number }[]
  ).map((r) => ({ titleId: r.title_id, viewers: r.viewers }));
}
