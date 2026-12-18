import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrowseView } from "@/components/browse/BrowseView";
import { RowSkeleton } from "@/components/browse/TmdbRow";
import { MyListView } from "@/components/browse/MyListView";
import { CATEGORY_LABELS, getFeatured, getRows, type Category } from "@/lib/catalog";
import { getCatalog } from "@/server/catalog";

const CATEGORIES = ["series", "films", "new", "my-list"] as const;
type Slug = (typeof CATEGORIES)[number];

function isSlug(s: string): s is Slug {
  return (CATEGORIES as readonly string[]).includes(s);
}

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/browse/[category]">): Promise<Metadata> {
  const { category } = await params;
  if (!isSlug(category)) return {};
  return { title: category === "my-list" ? "My List" : CATEGORY_LABELS[category as Category] };
}

export default function CategoryPage(props: PageProps<"/browse/[category]">) {
  // Reading params inside Suspense keeps client navigation instant: the
  // skeleton shows at once and the category streams in.
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <Category {...props} />
    </Suspense>
  );
}

function BrowseSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-[78vh] min-h-[460px] w-full animate-pulse bg-white/[0.04] sm:h-[56.25vw] sm:max-h-[90vh]" />
      <RowSkeleton />
      <RowSkeleton />
    </div>
  );
}

async function Category({ params }: PageProps<"/browse/[category]">) {
  const { category } = await params;
  if (!isSlug(category)) notFound();
  if (category === "my-list") return <MyListView />;
  const catalog = await getCatalog();
  return <BrowseView featured={getFeatured(catalog, category)} rows={getRows(catalog, category)} />;
}
