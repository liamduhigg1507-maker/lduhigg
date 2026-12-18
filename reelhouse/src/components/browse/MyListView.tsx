"use client";

import Link from "next/link";
import { useLibraryLoaded, useMyList } from "@/lib/store";
import type { Title } from "@/lib/types";
import { useCatalog } from "../CatalogProvider";
import { useBrowse } from "./BrowseProvider";
import { TitleGrid } from "./TitleGrid";

export function MyListView() {
  const { profile, canSee, query } = useBrowse();
  const { getTitle } = useCatalog();
  const hydrated = useLibraryLoaded(profile?.id);
  const { list } = useMyList(profile?.id);
  const titles = list.map((id) => getTitle(id)).filter((t): t is Title => !!t && canSee(t));
  const q = query.trim().toLowerCase();
  const shown = q ? titles.filter((t) => t.name.toLowerCase().includes(q)) : titles;

  return (
    <div className="px-[4%] pb-16 pt-28">
      <h1 className="mb-8 text-3xl font-bold sm:text-4xl">My List</h1>
      {!hydrated ? null : shown.length ? (
        <TitleGrid titles={shown} />
      ) : (
        <div className="max-w-md text-white/70">
          <p className="text-lg">{q ? "Nothing in your list matches that search." : "You haven't added any titles to your list yet."}</p>
          <p className="mt-3 text-sm">
            Hover over a title, or open its details, and press <span className="font-bold text-white">+</span> to add it.
          </p>
          <Link href="/browse" className="mt-6 inline-block rounded bg-white px-5 py-2 font-semibold text-black hover:bg-white/80">
            Browse titles
          </Link>
        </div>
      )}
    </div>
  );
}
