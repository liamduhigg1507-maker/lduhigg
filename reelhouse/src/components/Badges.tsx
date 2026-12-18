import { cx } from "@/lib/format";
import type { Maturity } from "@/lib/types";

export function MaturityBadge({ rating, className }: { rating: Maturity; className?: string }) {
  return (
    <span
      title={`Rated ${rating}`}
      className={cx(
        "inline-flex items-center border border-white/50 px-1.5 text-[0.75em] font-medium leading-[1.4] text-white/90",
        className,
      )}
    >
      {rating}
    </span>
  );
}

export function MatchScore({ value, className }: { value: number; className?: string }) {
  return <span className={cx("font-semibold text-[var(--color-match)]", className)}>{value}% Match</span>;
}

export function HdBadge() {
  return (
    <span className="rounded-[3px] border border-white/40 px-1 text-[0.65em] font-semibold leading-[1.5] text-white/80">
      HD
    </span>
  );
}

export function Top10Badge({ className }: { className?: string }) {
  return (
    <span
      aria-label="Top 10"
      className={cx(
        "inline-flex h-[1.6em] w-[1.45em] flex-col items-center justify-center rounded-[3px] bg-[var(--color-ember)] font-black leading-none text-[#141414]",
        className,
      )}
    >
      <span className="text-[0.38em] tracking-wider">TOP</span>
      <span className="text-[0.72em]">10</span>
    </span>
  );
}
