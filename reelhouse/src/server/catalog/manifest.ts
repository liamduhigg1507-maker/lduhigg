import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Licence, Maturity, TitleType } from "@/lib/types";
import { getPlaybackProvider } from "../providers";
import type { SourceRef } from "../providers/types";

/**
 * Content manifests: JSON files in ./content (or CONTENT_DIR). Each one lists
 * titles with their metadata, licence and authorised playback sources. Add or
 * edit a file, then run `npm run catalog:sync` (or POST /api/admin/sync); no
 * rebuild is needed.
 */

export interface ManifestEpisode {
  number: number;
  name: string;
  synopsis?: string;
  runtimeMin: number;
  sources: SourceRef[];
}

export interface ManifestTitle {
  id: string;
  name: string;
  type: TitleType;
  year: number;
  runtimeMin?: number;
  genres: string[];
  moods: string[];
  synopsis: string;
  cast: string[];
  directors?: string[];
  creators?: string[];
  rating: { label: Maturity; source: string; note: string };
  backdrop?: string;
  poster?: string;
  posterCredit?: { licence: string; page: string };
  previewStart: number;
  externalIds?: { wikidata?: string; imdb?: string; tmdb?: string };
  licence: Licence;
  addedAt: string;
  popularity?: { value: number; source: string; asOf: string };
  trailer?: { provider: "youtube"; key: string; name: string };
  sources?: SourceRef[];
  episodes?: ManifestEpisode[];
}

export interface Manifest {
  collection: string;
  featured?: string[];
  titles: ManifestTitle[];
}

const MATURITIES: readonly Maturity[] = ["G", "PG", "M", "MA15+", "R18+", "NR"];

export function contentDir(): string {
  return process.env.CONTENT_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), "content");
}

function validateSources(where: string, sources: SourceRef[] | undefined, errors: string[]): void {
  if (!sources?.length) {
    errors.push(`${where}: needs at least one source`);
    return;
  }
  sources.forEach((s, i) => {
    const provider = getPlaybackProvider(s.provider);
    if (!provider) return errors.push(`${where} source ${i}: unknown provider "${s.provider}"`);
    const problem = provider.validate(s);
    if (problem) errors.push(`${where} source ${i} (${s.provider}): ${problem}`);
  });
}

export function validateTitle(t: ManifestTitle, errors: string[]): void {
  const where = `title "${t.id}"`;
  if (!/^[a-z0-9-]+$/.test(t.id ?? "")) errors.push(`${where}: id must be lowercase letters, digits and dashes`);
  if (!t.name) errors.push(`${where}: missing name`);
  if (t.type !== "film" && t.type !== "series") errors.push(`${where}: type must be film or series`);
  if (!Number.isInteger(t.year)) errors.push(`${where}: missing year`);
  if (!MATURITIES.includes(t.rating?.label)) errors.push(`${where}: rating.label must be one of ${MATURITIES.join(", ")}`);
  if (!t.licence?.name || !t.licence.url || !t.licence.basis) errors.push(`${where}: licence needs name, url and basis`);
  if (!Array.isArray(t.genres) || !Array.isArray(t.cast) || !Array.isArray(t.moods)) errors.push(`${where}: genres, moods and cast must be arrays`);
  if (t.type === "film") validateSources(where, t.sources, errors);
  if (t.type === "series") {
    if (!t.episodes?.length) errors.push(`${where}: series needs episodes`);
    for (const e of t.episodes ?? []) validateSources(`${where} episode ${e.number}`, e.sources, errors);
  }
}

/** Read and check every manifest. Throws with all problems listed. */
export function loadManifests(dir = contentDir()): { titles: ManifestTitle[]; featured: string[]; hash: string } {
  const files = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json")).sort();
  const hash = createHash("sha256");
  const titles: ManifestTitle[] = [];
  const featured: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const text = readFileSync(path.join(dir, file), "utf8");
    hash.update(file).update(text);
    let m: Manifest;
    try {
      m = JSON.parse(text) as Manifest;
    } catch (err) {
      errors.push(`${file}: invalid JSON (${(err as Error).message})`);
      continue;
    }
    for (const t of m.titles ?? []) {
      validateTitle(t, errors);
      if (seen.has(t.id)) errors.push(`${file}: duplicate title id "${t.id}"`);
      seen.add(t.id);
      titles.push(t);
    }
    featured.push(...(m.featured ?? []));
  }
  for (const id of featured) if (!seen.has(id)) errors.push(`featured title "${id}" is not in any manifest`);
  if (errors.length) throw new Error(`Content manifest problems:\n- ${errors.join("\n- ")}`);
  return { titles, featured, hash: hash.digest("hex") };
}
