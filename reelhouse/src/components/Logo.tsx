import { cx } from "@/lib/format";

/** Original wordmark: a film-frame "R" mark plus the name. */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-2 select-none", className)} aria-label="Reelhouse">
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--color-ember)" />
        <path d="M10 24V8h7.2a5 5 0 0 1 1.1 9.9L23 24h-4.1l-4.2-5.8H13.6V24H10Zm3.6-9.1h3.4a1.8 1.8 0 0 0 0-3.6h-3.4v3.6Z" fill="#141414" />
      </svg>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-[0.18em] text-[var(--color-ember)] sm:text-2xl">
          REELHOUSE
        </span>
      )}
    </span>
  );
}
