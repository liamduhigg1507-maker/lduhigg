"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/shell/topbar";
import { api, fmtInt } from "@/lib/utils";

export default function Page() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { api("/api/analytics").then(setD); }, []);
  const card = "rounded-xl border border-line bg-white p-4";
  const Bars = ({ rows, k }: { rows: { count: number; [x: string]: any }[]; k: string }) => { const max = Math.max(1, ...rows.map((r) => r.count)); return rows.length ? <div className="space-y-2">{rows.sort((a, b) => b.count - a.count).map((r) => <div key={r[k]} className="grid grid-cols-[120px_1fr_48px] items-center gap-2"><span className="truncate capitalize text-muted">{String(r[k]).replace("_", " ")}</span><div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(r.count / max) * 100}%` }} /></div><span className="text-right tabular-nums">{fmtInt(r.count)}</span></div>)}</div> : <p className="text-muted">No data yet.</p>; };
  return <><Topbar title="Analytics" />
    <div className="mx-auto w-full max-w-5xl space-y-4 p-6">
      <p className="text-muted">Counts from this workspace’s own activity.</p>
      {!d ? <div className="skeleton h-24" /> : <>
        <div className="grid gap-3 sm:grid-cols-4">{[["Saved contacts", d.saved], ["Lists", d.lists], ["Actions (30 days)", d.activity30], ["Credits left", d.credits]].map(([l, v]) => <div key={l} className={card}><div className="text-[22px] font-semibold tabular-nums">{fmtInt(v)}</div><div className="text-muted">{l}</div></div>)}</div>
        <div className="grid gap-3 md:grid-cols-2"><div className={card}><h2 className="mb-3 font-semibold">Saved contacts by stage</h2><Bars rows={d.stages} k="stage" /></div><div className={card}><h2 className="mb-3 font-semibold">Activity by type (30 days)</h2><Bars rows={d.activityByType} k="type" /></div></div>
        <div className={card}><h2 className="mb-3 font-semibold">Enrichment outcomes</h2><Bars rows={d.enrichment} k="status" /></div>
      </>}
    </div></>;
}
