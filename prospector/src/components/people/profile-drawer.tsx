"use client";
import { useEffect, useState } from "react";
import { X, BookmarkPlus, BookmarkCheck, ListPlus, Sparkles, Copy, Mail, Phone, MapPin, Building2, Globe, Link2 as Linkedin, Clock, Briefcase, Users, ExternalLink } from "lucide-react";
import { api, cn, fmtInt, fmtMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { QualityBadge, Score, StatusDot } from "@/components/ui/badges";
import { useToast } from "@/components/ui/toast";
import { CRM_STATUSES } from "@/lib/taxonomy";
import { Avatar, Logo } from "./results-table";
import type { Row } from "./types";

type Detail = {
  contact: Row & { pastTitles: string[]; languages: string[]; keywords: string[]; persona: string; intentTopics: string[]; yearsExperience: number; monthsInRole: number };
  company: any; saved: { stage: string; notes: string; savedAt: string } | null;
  lists: { id: string; name: string }[]; activities: { id: string; type: string; detail: string; by: string; at: string }[];
  enrichments: { id: string; provider: string; status: string; credits: number; at: string }[]; related: Row[];
};
const TABS = ["Overview", "Company", "Activity", "Notes"] as const;

export function ProfileDrawer({ id, onClose, onOpen, onSave, onAddToList, onEnrich, onCopy, version }: {
  id: string; onClose: () => void; onOpen: (id: string) => void; onSave: (id: string) => Promise<void>; onAddToList: (id: string) => void; onEnrich: (id: string) => void; onCopy: (r: Row) => void; version: number;
}) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [notes, setNotes] = useState("");
  const toast = useToast();
  const load = () => api<Detail>(`/api/people/${id}`).then((x) => { setD(x); setNotes(x.saved?.notes ?? ""); setErr(null); }).catch((e) => setErr(e.message));
  useEffect(() => { setD(null); setTab("Overview"); load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (d) load(); }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  const patch = async (body: object) => { try { await api(`/api/people/${id}`, { method: "PATCH", json: body }); toast("Contact updated"); load(); } catch (e: any) { toast(e.message, "err"); } };
  const c = d?.contact;

  return (
    <aside role="dialog" aria-label="Prospect profile" className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[520px] flex-col border-l border-line bg-white shadow-2xl animate-drawer">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-muted">Prospect</span>
        <button onClick={onClose} className="rounded-md p-1.5 text-muted hover:bg-gray-100" aria-label="Close profile"><X className="h-4 w-4" /></button>
      </div>
      {err && <div className="m-4 rounded-md bg-red-50 p-3 text-[13px] text-red-700">{err} <button className="underline" onClick={load}>Retry</button></div>}
      {!d && !err && <div className="space-y-3 p-5">{[60, 40, 80, 70, 50].map((w, i) => <div key={i} className="skeleton h-4" style={{ width: `${w}%` }} />)}</div>}
      {d && c && <>
        <div className="shrink-0 border-b border-line px-5 pb-0 pt-4">
          <div className="flex gap-3">
            <Avatar name={`${c.firstName} ${c.lastName}`} size={48} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><h2 className="truncate text-[17px] font-semibold">{c.firstName} {c.lastName}</h2><QualityBadge q={c.quality} /></div>
              <p className="truncate text-[13px] text-ink">{c.title || "No title"}</p>
              <p className="flex items-center gap-1 text-[12.5px] text-muted"><Logo name={d.company.name} size={14} />{d.company.name}<span className="mx-1">·</span><MapPin className="h-3 w-3" />{[c.city, c.country].filter(Boolean).join(", ")}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button size="sm" variant={d.saved ? "secondary" : "primary"} disabled={!!d.saved} onClick={async () => { await onSave(c.id); load(); }}>{d.saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}{d.saved ? "Saved" : "Save contact"}</Button>
            <Button size="sm" onClick={() => onAddToList(c.id)}><ListPlus className="h-3.5 w-3.5" />Add to list</Button>
            <Button size="sm" onClick={() => onEnrich(c.id)}><Sparkles className="h-3.5 w-3.5" />Enrich</Button>
            <Button size="sm" onClick={() => onCopy(c)}><Copy className="h-3.5 w-3.5" />Copy</Button>
            <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
          </div>
          <nav className="mt-3 flex gap-4" role="tablist">
            {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 pb-2 text-[13px] font-medium", tab === t ? "border-brand-600 text-ink" : "border-transparent text-muted hover:text-ink")}>{t}{t === "Activity" && d.activities.length ? ` (${d.activities.length})` : ""}</button>)}
          </nav>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto p-5 text-[13px]">
          {tab === "Overview" && <div className="space-y-5">
            <Section title="Contact information">
              <Field icon={Mail} label="Email">{c.email ? <span className="flex items-center gap-1.5"><StatusDot status={c.emailStatus} /><a className="text-brand-700 hover:underline" href={`mailto:${c.email}`}>{c.email}</a><span className="text-muted">· {c.emailStatus}</span></span> : <span className="text-muted">Not available · try Enrich</span>}</Field>
              <Field icon={Phone} label="Phone">{c.phone ? <span className="flex items-center gap-1.5"><StatusDot status={c.phoneStatus} />{c.phone}</span> : <span className="text-muted capitalize">{c.phoneStatus === "requested" ? "Requested" : "Not available"}</span>}</Field>
              <Field icon={Linkedin} label="LinkedIn">{c.linkedinUrl ? <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-brand-700 hover:underline">Profile<ExternalLink className="h-3 w-3" /></a> : <span className="text-muted">Not supplied by the data provider</span>}</Field>
              <Field icon={MapPin} label="Location">{[c.city, c.state, c.country].filter(Boolean).join(", ") || "—"}</Field>
            </Section>
            <Section title="Scores">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-line p-3"><div className="mb-1 text-[11.5px] text-muted">Prospect score</div><Score value={c.prospectScore} /></div>
                <div className="rounded-lg border border-line p-3"><div className="mb-1 text-[11.5px] text-muted">Recommendation</div><Score value={c.recommendationScore} /></div>
              </div>
              <p className="mt-2 text-[12px] text-muted">Intent: <b className="capitalize text-ink">{c.intentLevel}</b>{c.intentTopics.length > 0 && <> · {c.intentTopics.join(", ")}</>}{c.signals.length > 0 && <> · Signals: {c.signals.join(", ")}</>}</p>
            </Section>
            <Section title="Experience">
              <Field icon={Briefcase} label="Current">{c.title || "—"} at {d.company.name} <span className="text-muted">· {Math.floor(c.monthsInRole / 12)}y {c.monthsInRole % 12}m in role</span></Field>
              <Field icon={Clock} label="Total">{c.yearsExperience} years · {c.seniority} · {c.department}</Field>
              {c.pastTitles.length > 0 && <Field icon={Briefcase} label="Previously">{c.pastTitles.join(" · ")}</Field>}
              <Field icon={Users} label="Persona">{c.persona}{c.languages.length ? ` · Speaks ${c.languages.join(", ")}` : ""}</Field>
            </Section>
            <Section title={`Lists (${d.lists.length})`}>
              {d.lists.length ? <div className="flex flex-wrap gap-1.5">{d.lists.map((l) => <span key={l.id} className="rounded-md bg-gray-100 px-2 py-0.5 text-[12px]">{l.name}</span>)}</div> : <p className="text-muted">Not in any list.</p>}
            </Section>
            <Section title="Related contacts at this company">
              {d.related.length ? d.related.map((r) => <button key={r.id} onClick={() => onOpen(r.id)} className="flex w-full items-center gap-2.5 rounded-md px-1 py-1.5 text-left hover:bg-gray-50">
                <Avatar name={`${r.firstName} ${r.lastName}`} size={24} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.firstName} {r.lastName}</span><span className="block truncate text-[12px] text-muted">{r.title}</span></span><span className="text-[12px] text-muted tabular-nums">{r.recommendationScore}</span></button>)
                : <p className="text-muted">No other contacts found.</p>}
            </Section>
          </div>}
          {tab === "Company" && <div className="space-y-5">
            <div className="flex items-center gap-3"><Logo name={d.company.name} size={36} /><div><div className="text-[15px] font-semibold">{d.company.name}</div><div className="text-[12.5px] text-muted">{d.company.industry} · {d.company.companyType}</div></div><QualityBadge q={d.company.quality} className="ml-auto" /></div>
            {d.company.description && <p className="leading-relaxed text-ink">{d.company.description}</p>}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <KV k="Website" v={d.company.domain ? <span className="flex items-center gap-1"><Globe className="h-3 w-3 text-muted" />{d.company.domain}</span> : "—"} />
              <KV k="Employees" v={d.company.employees ? fmtInt(d.company.employees) : "—"} />
              <KV k="Revenue" v={fmtMoney(d.company.revenue)} />
              <KV k="Headquarters" v={[d.company.hqCity, d.company.hqState, d.company.hqCountry].filter(Boolean).join(", ") || "—"} />
              <KV k="Founded" v={d.company.foundedYear || "—"} />
              <KV k="Funding" v={`${d.company.fundingStage}${d.company.totalFunding ? ` · ${fmtMoney(d.company.totalFunding)}` : ""}`} />
              <KV k="Headcount growth" v={`${d.company.headcountGrowth > 0 ? "+" : ""}${d.company.headcountGrowth}%`} />
              <KV k="Phone" v={d.company.phone ?? "—"} />
            </div>
            {d.company.technologies.length > 0 && <Section title="Technologies"><div className="flex flex-wrap gap-1.5">{d.company.technologies.map((t: string) => <span key={t} className="rounded-md border border-line px-2 py-0.5 text-[12px]">{t}</span>)}</div></Section>}
            {d.company.keywords.length > 0 && <Section title="Keywords"><div className="flex flex-wrap gap-1.5">{d.company.keywords.map((t: string) => <span key={t} className="rounded-md bg-gray-100 px-2 py-0.5 text-[12px]">{t}</span>)}</div></Section>}
          </div>}
          {tab === "Activity" && <div>
            {d.activities.length === 0 && <p className="text-muted">No activity yet. Saving, listing, enriching and exporting are recorded here.</p>}
            <ol className="relative space-y-3 border-l border-line pl-4">
              {d.activities.map((a) => <li key={a.id}><span className="absolute -left-[4.5px] mt-1.5 h-2 w-2 rounded-full bg-brand-500" /><div>{a.detail}</div><div className="text-[11.5px] text-muted">{a.by} · {new Date(a.at).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" })}</div></li>)}
            </ol>
            {d.enrichments.length > 0 && <Section title="Enrichment history" className="mt-6">{d.enrichments.map((e) => <div key={e.id} className="flex justify-between py-1 text-[12.5px]"><span>{e.provider} · <span className="capitalize">{e.status.replace("_", " ")}</span></span><span className="text-muted">{e.credits} cr · {new Date(e.at).toLocaleDateString("en-AU")}</span></div>)}</Section>}
          </div>}
          {tab === "Notes" && (d.saved ? <div className="space-y-3">
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-muted">CRM stage</span>
              <select value={d.saved.stage} onChange={(e) => patch({ stage: e.target.value })} className="h-8 w-full rounded-md border border-line bg-white px-2">{CRM_STATUSES.slice(1).map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-muted">Notes</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={8} className="w-full rounded-md border border-line p-2 outline-none focus:border-brand-500" placeholder="Add context for your team…" /></label>
            <Button variant="primary" disabled={notes === d.saved.notes} onClick={() => patch({ notes })}>Save notes</Button>
          </div> : <div className="rounded-lg border border-dashed border-line p-6 text-center"><p className="mb-3 text-muted">Save this contact to add notes and track a CRM stage.</p><Button variant="primary" onClick={async () => { await onSave(c.id); load(); }}><BookmarkPlus className="h-3.5 w-3.5" />Save contact</Button></div>)}
        </div>
      </>}
    </aside>
  );
}
const Section = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => <section className={className}><h3 className="mb-2 text-[11.5px] font-semibold uppercase tracking-wide text-muted">{title}</h3>{children}</section>;
const Field = ({ icon: I, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) => <div className="flex gap-2.5 py-1"><I className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" /><span className="w-20 shrink-0 text-muted">{label}</span><span className="min-w-0 flex-1">{children}</span></div>;
const KV = ({ k, v }: { k: string; v: React.ReactNode }) => <div><div className="text-[11.5px] text-muted">{k}</div><div className="mt-0.5">{v}</div></div>;
