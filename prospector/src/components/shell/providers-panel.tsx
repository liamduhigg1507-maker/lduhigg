"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { api } from "@/lib/utils";
import { QualityBadge } from "@/components/ui/badges";

export function ProvidersPanel() {
  const [p, setP] = useState<{ providers: any[]; enricher: string } | null>(null);
  useEffect(() => { api("/api/providers").then(setP); }, []);
  if (!p) return <div className="skeleton h-24" />;
  return <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
    {p.providers.map((x) => <div key={x.id} className="flex gap-3 p-4">
      {x.configured ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{x.name}</span><QualityBadge q={x.quality} />{p.enricher === x.id && <span className="rounded bg-brand-50 px-1.5 text-[11px] font-semibold text-brand-700">Active enricher</span>}
          <span className="text-[11.5px] text-muted">{x.capabilities.join(" · ")}</span></div>
        <p className="mt-0.5 text-muted">{x.description}</p>
        <p className="mt-1 text-[12px]">{x.configured ? <span className="text-emerald-700">Connected</span> : <span className="text-amber-700">Not connected.</span>} <span className="text-muted">{x.setupHint}</span></p>
      </div></div>)}
  </div>;
}
