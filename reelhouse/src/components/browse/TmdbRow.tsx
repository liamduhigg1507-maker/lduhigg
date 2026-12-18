import { getTmdbTrending, tmdbEnabled } from "@/lib/tmdb";
import { FilteredRow } from "./FilteredRow";

/** "Popular on TMDB" row. Renders nothing unless a TMDB key is configured. */
export async function TmdbRow() {
  if (!tmdbEnabled()) return null;
  const titles = await getTmdbTrending();
  if (titles.length === 0) return null;
  return <FilteredRow label="Popular on TMDB This Week" titles={titles} />;
}

export function RowSkeleton() {
  return (
    <div className="my-[3vw] px-[4%]" aria-hidden>
      <div className="mb-3 h-5 w-48 animate-pulse rounded bg-white/10" />
      <div className="flex gap-[0.4vw] overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="aspect-video shrink-0 basis-[46%] animate-pulse rounded-md bg-white/[0.07] sm:basis-[31%] md:basis-[23.6%] lg:basis-[19%] xl:basis-[15.8%]" />
        ))}
      </div>
    </div>
  );
}
