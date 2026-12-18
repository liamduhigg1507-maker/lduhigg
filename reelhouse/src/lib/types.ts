export type TitleType = "film" | "series";

/** Australian classification labels, plus NR for titles with no local rating (e.g. from TMDB). */
export type Maturity = "G" | "PG" | "M" | "MA15+" | "NR";

export type StreamKind = "hls" | "mp4";

export interface Stream {
  id: string;
  kind: StreamKind;
  src: string;
  /** Human label shown in credits, e.g. "Big Buck Bunny (HLS, full film)". */
  label: string;
  /** Who made it and under what licence. */
  credit: string;
  licenceUrl: string;
  /** Approximate length in seconds, used before metadata loads. */
  durationSec: number;
}

export interface Episode {
  number: number;
  name: string;
  synopsis: string;
  runtimeMin: number;
}

export interface Title {
  id: string;
  name: string;
  type: TitleType;
  year: number;
  maturity: Maturity;
  maturityNote: string;
  /** 0–99 "match" score shown on cards. */
  match: number;
  /** Films: runtime in minutes. */
  runtimeMin?: number;
  /** Series: episodes of season 1 (the demo only has one season). */
  episodes?: Episode[];
  genres: string[];
  moods: string[];
  synopsis: string;
  cast: string[];
  creators: string[];
  /** Landscape still (local path or remote URL). Generated art is used when missing. */
  image?: string;
  /** Portrait poster (TMDB only). */
  poster?: string;
  /** Three colours for generated art. */
  palette: [string, string, string];
  streamId: string;
  /** Seconds into the stream where hover / hero previews start. */
  previewStart: number;
  original: boolean;
  isNew: boolean;
  /** True when the title is real (an open film) rather than a made-up demo title. */
  isOpenFilm: boolean;
  source: "catalog" | "tmdb";
}

export interface RowDef {
  id: string;
  label: string;
  titleIds: string[];
  variant?: "standard" | "top10";
}

export interface Catalog {
  featuredId: string;
  streams: Record<string, Stream>;
  titles: Title[];
  trending: string[];
  top10: string[];
}

export interface Profile {
  id: string;
  name: string;
  avatar: number;
  kids: boolean;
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
