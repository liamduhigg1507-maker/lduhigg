import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { getCatalog, getCatalogTitle } from "@/server/catalog";
import { getTmdbTitle, getWhereToWatch, tmdbEnabled } from "@/server/providers/tmdb";
import type { Title } from "@/lib/types";

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.titles.map((t) => ({ id: t.id }));
}

async function findTitle(id: string): Promise<Title | null> {
  return (await getCatalogTitle(id)) ?? (id.startsWith("tmdb-") ? await getTmdbTitle(id) : null);
}

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const title = await findTitle((await params).id);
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
  const title = await findTitle(id);
  if (!title) notFound();
  if (title.availability === "external") return <NotStreamingHere title={title} />;
  const episode = typeof e === "string" && /^\d+$/.test(e) ? Number(e) : undefined;
  if (title.type === "series" && episode && !title.episodes?.some((ep) => ep.number === episode)) notFound();
  // Key on episode so changing episode starts a fresh player.
  return <VideoPlayer key={`${title.id}-${episode ?? 0}`} title={title} episode={episode} />;
}

/** Titles without an authorised source here: the trailer and where to watch them legally. */
async function NotStreamingHere({ title }: { title: Title }) {
  const where = tmdbEnabled() && title.externalIds.tmdb ? await getWhereToWatch(title.externalIds.tmdb).catch(() => null) : null;
  return (
    <main className="mx-auto max-w-4xl px-[4%] py-10">
      <Link href="/browse" className="text-sm text-white/70 underline hover:text-white">
        ← Back to browse
      </Link>
      <h1 className="mt-6 font-display text-4xl font-black uppercase">{title.name}</h1>
      <p className="mt-2 text-white/70">
        {title.year} · Reelhouse doesn&apos;t have the rights to stream this title.
      </p>
      {title.trailer && (
        <div className="relative mt-6 aspect-video overflow-hidden rounded-md bg-black">
          <iframe
            title={`${title.name}: ${title.trailer.name}`}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(title.trailer.key)}?rel=0`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        </div>
      )}
      <p className="mt-6 leading-relaxed">{title.synopsis}</p>
      <h2 className="mt-8 text-xl font-bold">Where to watch{where ? ` (${where.region})` : ""}</h2>
      {where ? (
        <>
          <ul className="mt-3 flex flex-wrap gap-2">
            {where.options.map((o) => (
              <li key={`${o.provider}-${o.type}`} className="rounded bg-white/[0.06] px-3 py-1.5 text-sm">
                {o.provider} <span className="text-white/50">· {o.type}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-white/50">
            Availability from JustWatch via TMDB.{" "}
            <a href={where.link} target="_blank" rel="noreferrer" className="underline">
              See all options
            </a>
          </p>
        </>
      ) : (
        <p className="mt-2 text-white/60">No streaming, rental or purchase options are listed for your region right now.</p>
      )}
      <p className="mt-8 text-xs text-white/40">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </main>
  );
}

function PlayerFallback() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-black" role="status" aria-label="Loading player">
      <span className="h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-[var(--color-ember)]" />
    </div>
  );
}
