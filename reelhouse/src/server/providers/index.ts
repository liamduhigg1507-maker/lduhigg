import { direct } from "./direct";
import { internetArchive } from "./internet-archive";
import { tmdbEnabled, tmdbInfo } from "./tmdb";
import type { PlaybackProvider } from "./types";

/**
 * The provider registry. Playback providers resolve manifest entries into
 * streams; metadata providers add titles and information. To add a source,
 * write an adapter (see ./types.ts) and list it here.
 */
const PLAYBACK: PlaybackProvider[] = [internetArchive, direct];

const byId = new Map(PLAYBACK.map((p) => [p.id, p]));

export function getPlaybackProvider(id: string): PlaybackProvider | undefined {
  return byId.get(id);
}

export interface ProviderSummary {
  id: string;
  name: string;
  kind: "playback" | "metadata";
  website: string;
  description: string;
  env: string[];
  configured: boolean;
}

export function listProviders(): ProviderSummary[] {
  return [
    ...PLAYBACK.map((p) => ({
      id: p.id,
      name: p.name,
      kind: "playback" as const,
      website: p.website,
      description: p.rights,
      env: p.env,
      configured: true,
    })),
    {
      id: tmdbInfo.id,
      name: tmdbInfo.name,
      kind: "metadata" as const,
      website: tmdbInfo.website,
      description: tmdbInfo.role,
      env: tmdbInfo.env,
      configured: tmdbEnabled(),
    },
    {
      id: "wikidata",
      name: "Wikidata and Wikimedia Commons",
      kind: "metadata" as const,
      website: "https://www.wikidata.org",
      description: "Directors, cast, dates and IDs for the catalogue; posters from Wikimedia Commons (public domain or CC BY).",
      env: [],
      configured: true,
    },
  ];
}
