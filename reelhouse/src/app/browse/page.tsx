import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseView } from "@/components/browse/BrowseView";
import { RowSkeleton, TmdbRow } from "@/components/browse/TmdbRow";
import { getFeatured, getRows } from "@/lib/catalog";
import { getCatalog } from "@/server/catalog";

export const metadata: Metadata = { title: "Home" };

export default async function BrowsePage() {
  const catalog = await getCatalog();
  return (
    <BrowseView
      featured={getFeatured(catalog, "home")}
      rows={getRows(catalog, "home")}
      personalRows
      extra={
        <Suspense fallback={<RowSkeleton />}>
          <TmdbRow />
        </Suspense>
      }
    />
  );
}
