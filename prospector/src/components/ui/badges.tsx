import { cn } from "@/lib/utils";
const Q: Record<string, string> = { VERIFIED: "bg-emerald-50 text-emerald-700 ring-emerald-200", ENRICHED: "bg-sky-50 text-sky-700 ring-sky-200", UNVERIFIED: "bg-amber-50 text-amber-700 ring-amber-200", DEMO: "bg-violet-50 text-violet-700 ring-violet-200" };
export function QualityBadge({ q, className }: { q: string; className?: string }) {
  return <span title={`Data quality: ${q.toLowerCase()}`} className={cn("inline-flex h-[18px] items-center rounded px-1.5 text-[10.5px] font-semibold uppercase tracking-wide ring-1 ring-inset", Q[q] ?? Q.UNVERIFIED, className)}>{q.toLowerCase()}</span>;
}
export function StatusDot({ status }: { status: string }) {
  const c = status === "verified" || status === "available" ? "bg-emerald-500" : status === "likely" || status === "requested" ? "bg-amber-400" : status === "unverified" ? "bg-orange-400" : "bg-gray-300";
  return <span className={cn("inline-block h-1.5 w-1.5 shrink-0 rounded-full", c)} />;
}
export function Score({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.round((value / max) * 100);
  const color = pct >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-brand-500" : pct >= 40 ? "bg-amber-400" : "bg-gray-300";
  return <div className="flex items-center gap-2"><div className="h-1.5 w-12 overflow-hidden rounded-full bg-gray-100"><div className={cn("h-full rounded-full", color)} style={{ width: `${pct}%` }} /></div><span className="tabular-nums text-[12px] text-ink">{value}</span></div>;
}
