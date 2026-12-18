import { allStreams } from "@/lib/catalog";
import { tmdbEnabled } from "@/lib/tmdb";

export function Footer() {
  const streams = allStreams();
  return (
    <footer className="mx-auto max-w-[980px] px-[4%] pb-12 pt-8 text-[13px] text-[#808080]">
      <p className="font-semibold text-white/70">Reelhouse is a demo streaming interface.</p>
      <p className="mt-1">
        It is not affiliated with any streaming service. Titles marked as made up are fictional, and all video comes from
        openly licensed sample streams.
      </p>
      <h2 className="mb-2 mt-6 text-white/60">Video credits</h2>
      <ul className="space-y-1">
        {streams.map((s) => (
          <li key={s.id}>
            {s.label}: {s.credit}{" "}
            <a href={s.licenceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white/80">
              Licence
            </a>
          </li>
        ))}
        <li>Stills are frames taken from the same open films and footage.</li>
      </ul>
      {tmdbEnabled() && (
        <p className="mt-4">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      )}
    </footer>
  );
}
