import Image from "next/image";
import { cx } from "@/lib/format";
import type { Title } from "@/lib/types";

interface Props {
  title: Title;
  /** "card" adds the title text over the image, like a box-art logo. */
  variant?: "backdrop" | "card" | "poster";
  sizes?: string;
  priority?: boolean;
  className?: string;
  showName?: boolean;
}

/**
 * Title artwork. Uses the title's still when it has one; made-up demo titles
 * get generated art from their palette, so no third-party posters are needed.
 */
export function Artwork({ title, variant = "card", sizes, priority, className, showName = variant !== "backdrop" }: Props) {
  const src = variant === "poster" && title.poster ? title.poster : title.image;
  const [a, b, c] = title.palette;
  const seed = hash(title.id);
  // Callers may position the artwork absolutely; otherwise it's the positioning context.
  const positioned = /(^|\s)(absolute|fixed)(\s|$)/.test(className ?? "") ? "" : "relative";

  return (
    <div className={cx(positioned, "overflow-hidden bg-neutral-800", className)}>
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          priority={priority}
          sizes={sizes ?? "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 16vw"}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 90% at ${20 + (seed % 60)}% ${10 + (seed % 30)}%, ${b} 0%, transparent 55%),
              radial-gradient(90% 80% at ${80 - (seed % 40)}% 100%, ${c}55 0%, transparent 60%),
              linear-gradient(${(seed % 4) * 45 + 120}deg, ${a} 0%, ${a} 35%, ${b}aa 100%)`,
          }}
        >
          <GeneratedPattern seed={seed} color={c} />
          <div className="absolute inset-0 bg-[url('/grain.svg')] opacity-[0.18] mix-blend-overlay" />
        </div>
      )}

      {title.original && showName && (
        <span
          aria-hidden
          className="absolute left-2 top-2 grid h-5 w-5 place-items-center rounded-[5px] bg-[var(--color-ember)] text-[11px] font-black text-[#141414] shadow"
        >
          R
        </span>
      )}

      {showName && (
        <div
          className={cx(
            "absolute inset-x-0 bottom-0 p-[6%]",
            src && "bg-gradient-to-t from-black/75 via-black/25 to-transparent pt-[18%]",
          )}
        >
          <p
            className={cx(
              "font-display font-extrabold uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]",
              variant === "poster" ? "break-words text-[clamp(0.7rem,1.05vw,1.1rem)] [hyphens:auto]" : "text-[clamp(0.8rem,1.35vw,1.35rem)]",
              !src && "text-balance",
            )}
          >
            {title.name}
          </p>
        </div>
      )}
    </div>
  );
}

function GeneratedPattern({ seed, color }: { seed: number; color: string }) {
  const kind = seed % 3;
  if (kind === 0) {
    // Concentric rings.
    return (
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {[14, 26, 38, 50, 62].map((r) => (
          <circle key={r} cx={110 + (seed % 30)} cy={30} r={r} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={0.6} />
        ))}
      </svg>
    );
  }
  if (kind === 1) {
    // Horizon lines.
    return (
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1="0" x2="160" y1={50 + i * i * 0.6} y2={50 + i * i * 0.6} stroke={color} strokeOpacity={0.3} strokeWidth={0.4} />
        ))}
        <circle cx={40 + (seed % 70)} cy={46} r={14} fill={color} fillOpacity={0.35} />
      </svg>
    );
  }
  // Diagonal light beams.
  return (
    <svg className="absolute inset-0 h-full w-full opacity-35" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {[0, 1, 2].map((i) => (
        <polygon key={i} points={`${30 + i * 35},0 ${45 + i * 35},0 ${95 + i * 25},90 ${70 + i * 25},90`} fill={color} fillOpacity={0.12 + i * 0.05} />
      ))}
    </svg>
  );
}

function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
