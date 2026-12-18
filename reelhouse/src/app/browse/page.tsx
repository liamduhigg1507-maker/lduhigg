import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseView } from "@/components/browse/BrowseView";
import { RowSkeleton, TmdbRow } from "@/components/browse/TmdbRow";
import { getFeatured, getRows } from "@/lib/catalog";

export const metadata: Metadata = { title: "Home" };

export default function BrowsePage() {
  return (
    <BrowseView
      featured={getFeatured("home")}
      rows={getRows("home")}
      personalRows
      extra={
        <Suspense fallback={<RowSkeleton />}>
          <TmdbRow />
        </Suspense>
      }
    />
  );
}
