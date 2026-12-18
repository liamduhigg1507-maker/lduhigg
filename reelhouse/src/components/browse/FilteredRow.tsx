"use client";

import type { Title } from "@/lib/types";
import { useBrowse } from "./BrowseProvider";
import { Row } from "./Row";

/** A row whose titles come from the server (e.g. TMDB), filtered for the active profile. */
export function FilteredRow({ label, titles }: { label: string; titles: Title[] }) {
  const { canSee } = useBrowse();
  return <Row label={label} titles={titles.filter(canSee)} />;
}
