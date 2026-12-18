import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { catalog, getTitle } from "@/lib/catalog";
import { getTmdbTitle } from "@/lib/tmdb";

export function generateStaticParams() {
  return catalog.titles.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const { id } = await params;
  const title = getTitle(id);
  return { title: title ? `Watch ${title.name}` : "Watch" };
}

export default function WatchPage(props: PageProps<"/watch/[id]">) {
  return (
    <Suspense fallback={<PlayerFallback />}>
      <Watch {...props} />
    </Suspense>
  );
}

async function Watch({ params, searchParams }: PageProps<"/watch/[id]">) {
  const { id } = await params;
  const { e } = await searchParams;
  const title = getTitle(id) ?? (id.startsWith("tmdb-") ? await getTmdbTitle(id) : null);
  if (!title) notFound();
  const episode = typeof e === "string" && /^\d+$/.test(e) ? Number(e) : undefined;
  // Key on episode so changing episode starts a fresh player.
  return <VideoPlayer key={`${title.id}-${episode ?? 0}`} title={title} episode={episode} />;
}

function PlayerFallback() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-black" role="status" aria-label="Loading player">
      <span className="h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-[var(--color-ember)]" />
    </div>
  );
}
