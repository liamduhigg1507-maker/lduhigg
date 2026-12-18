export type TitleType = "film" | "series";

/** Australian classification labels, plus NR for titles with no rating. */
export type Maturity = "G" | "PG" | "M" | "MA15+" | "R18+" | "NR";

export type StreamKind = "hls" | "dash" | "mp4";

export interface SubtitleTrack {
  lang: string;
  label: string;
  /** Same-origin URL served by /api/subtitles (converted to WebVTT). */
  src: string;
}

/** One authorised way to play a film or episode, resolved by a provider adapter. */
export interface PlaybackSource {
  /** Stable id: `${titleId}:${episode}:${index}`. */
  id: string;
  /** Provider registry id, e.g. "internet-archive". */
  provider: string;
  providerName: string;
  kind: StreamKind;
  src: string;
  durationSec: number;
  /** Where the file is published, shown as provenance. */
  pageUrl?: string;
  /** Short description of the host, e.g. "Mux (HLS test stream)". */
  host?: string;
  subtitles: SubtitleTrack[];
}

export interface Licence {
  name: string;
  url: string;
  /** Plain-English reason the title may be streamed. */
  basis: string;
  attribution?: string;
}

export interface Episode {
  number: number;
  name: string;
  synopsis?: string;
  runtimeMin: number;
  sources: PlaybackSource[];
}

export interface Trailer {
  provider: "youtube";
  key: string;
  name: string;
}

export interface WatchOption {
  provider: string;
  type: "stream" | "free" | "ads" | "rent" | "buy";
  logo?: string;
}

/** Where a title can be watched legally, from TMDB's watch-provider data (JustWatch). */
export interface WhereToWatch {
  region: string;
  link: string;
  options: WatchOption[];
}

/**
 * "playable": has at least one authorised playback source here.
 * "external": metadata only; the details view shows where to watch it legally.
 */
export type Availability = "playable" | "external";

export interface Title {
  id: string;
  name: string;
  type: TitleType;
  year: number;
  /** Rating shown on badges. Kids profiles only see G and PG. */
  maturity: Maturity;
  maturityNote: string;
  /** Who set the rating, e.g. "Reelhouse advisory" or "TMDB (AU)". */
  ratingSource: string;
  /** Films: runtime in minutes. */
  runtimeMin?: number;
  /** Series: the episodes available here. */
  episodes?: Episode[];
  genres: string[];
  moods: string[];
  synopsis: string;
  cast: string[];
  directors: string[];
  creators: string[];
  /** Landscape backdrop (local path or remote URL). */
  image?: string;
  /** Portrait poster. */
  poster?: string;
  posterCredit?: { licence: string; page: string };
  /** Seconds into the first source where hover / hero previews start. */
  previewStart: number;
  /** Films: authorised playback sources, best first. Empty for series and external titles. */
  sources: PlaybackSource[];
  trailer?: Trailer;
  licence?: Licence;
  externalIds: { wikidata?: string; imdb?: string; tmdb?: string };
  /** ISO date the title was added to Reelhouse. */
  addedAt: string;
  /** Popularity signal and where it comes from, used for Top 10 and sorting. */
  popularity?: { value: number; source: string; asOf: string };
  availability: Availability;
  origin: "catalog" | "tmdb";
}

export interface RowDef {
  id: string;
  label: string;
  titleIds: string[];
  variant?: "standard" | "top10";
}

export interface Catalog {
  titles: Title[];
  /** Hero rotation, best first. */
  featured: string[];
  /** Ids of the Top 10, by popularity. */
  top10: string[];
}

export interface Profile {
  id: string;
  name: string;
  avatar: number;
  kids: boolean;
  prefs: ProfilePrefs;
}

export interface ProfilePrefs {
  /** Muted previews in the hero, hover cards and details. */
  autoplayPreviews: boolean;
  /** Preferred subtitle language (BCP 47), or null for off. */
  subtitleLang: string | null;
  /** Preferred audio language when a stream has several. */
  audioLang: string | null;
}

export interface WatchProgress {
  /** Seconds watched. */
  t: number;
  /** Total seconds. */
  d: number;
  /** Epoch ms of last update. */
  at: number;
  episode?: number;
}

export type Rating = "up" | "down" | "love";

export interface Account {
  id: string;
  email: string;
}

export interface Recommendation {
  titleId: string;
  /** 0–99, shown as "% Match". */
  match: number;
  /** "Because you watched Charade" style reason. */
  because?: string;
}
