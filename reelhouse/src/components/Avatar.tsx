import { cx } from "@/lib/format";

/** Original, simple profile avatars: a coloured tile with a friendly face. */
export const AVATARS = [
  { bg: "#2563eb", fg: "#dbeafe" },
  { bg: "#d97706", fg: "#fef3c7" },
  { bg: "#059669", fg: "#d1fae5" },
  { bg: "#db2777", fg: "#fce7f3" },
  { bg: "#7c3aed", fg: "#ede9fe" },
  { bg: "#dc2626", fg: "#fee2e2" },
];

export function Avatar({ index, className }: { index: number; className?: string }) {
  const { bg, fg } = AVATARS[index % AVATARS.length];
  const face = index % 3;
  return (
    <svg viewBox="0 0 100 100" className={cx("shrink-0", className)} aria-hidden style={{ background: bg }}>
      <rect width="100" height="100" fill={bg} />
      <circle cx="78" cy="20" r="34" fill="#ffffff" opacity="0.08" />
      {face === 0 && (
        <>
          <rect x="30" y="34" width="9" height="16" rx="4.5" fill={fg} />
          <rect x="61" y="34" width="9" height="16" rx="4.5" fill={fg} />
          <path d="M28 64c12 12 32 12 44 0" stroke={fg} strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      )}
      {face === 1 && (
        <>
          <circle cx="35" cy="42" r="6" fill={fg} />
          <circle cx="65" cy="42" r="6" fill={fg} />
          <path d="M33 62h34a17 17 0 0 1-34 0Z" fill={fg} />
        </>
      )}
      {face === 2 && (
        <>
          <path d="M27 44c4-6 12-6 16 0M57 44c4-6 12-6 16 0" stroke={fg} strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M34 64c9 8 23 8 32 0" stroke={fg} strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="26" cy="58" r="5" fill="#ffffff" opacity="0.25" />
          <circle cx="74" cy="58" r="5" fill="#ffffff" opacity="0.25" />
        </>
      )}
    </svg>
  );
}
