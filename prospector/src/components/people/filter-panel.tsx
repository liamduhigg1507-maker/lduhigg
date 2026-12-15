"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Search, X, Bookmark, Trash2, User, Building2, Layers, Plus, Minus } from "lucide-react";
import { FILTERS, FilterDef, FilterGroup, FilterValue, PeopleQuery, activeFilterCount } from "@/lib/filters";
import { cn, api } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

const GROUPS: { key: FilterGroup; label: string; icon: React.ElementType }[] = [
  { key: "person", label: "Person", icon: User }, { key: "company", label: "Company", icon: Building2 }, { key: "additional", label: "More", icon: Layers },
];
type Opt = { value: string; label: string; count?: number };

export function useLabels() {
  // Value → label for list ids, so chips show names rather than ids.
  const [lists, setLists] = useState<Record<string, string>>({});
  const refresh = () => api<{ lists: { id: string; name: string }[] }>("/api/lists").then((r) => setLists(Object.fromEntries(r.lists.map((l) => [l.id, l.name])))).catch(() => {});
  useEffect(() => { refresh(); }, []);
  return { label: (key: string, v: string) => (key === "lists" ? lists[v] ?? "List" : v), refresh };
}

export function FilterPanel({ query, setFilter, clearAll, savedSearches, onApplySaved, onDeleteSaved, onSaveSearch, label }: {
  query: PeopleQuery;
  setFilter: (key: string, v: FilterValue) => void;
  clearAll: () => void;
  savedSearches: { id: string; name: string; query: any }[];
  onApplySaved: (s: { q: string; filters: Record<string, FilterValue> }) => void;
  onDeleteSaved: (id: string) => void;
  onSaveSearch: () => void;
  label: (key: string, v: string) => string;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [find, setFind] = useState("");
  const count = activeFilterCount(query.filters);
  const visible = FILTERS.filter((f) => f.label.toLowerCase().includes(find.toLowerCase()));

  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-r border-line bg-white" aria-label="Filters">
      <div className="flex h-11 items-center justify-between border-b border-line px-3">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold">Filters{count > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] text-white tabular-nums">{count}</span>}</div>
        <div className="flex items-center gap-1">
          <button onClick={onSaveSearch} disabled={!count && !query.q} className="rounded px-1.5 py-1 text-[12px] font-medium text-brand-600 hover:bg-brand-50 disabled:text-gray-300 disabled:hover:bg-transparent">Save search</button>
          <button onClick={clearAll} disabled={!count && !query.q} className="rounded px-1.5 py-1 text-[12px] text-muted hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-transparent">Clear all</button>
        </div>
      </div>
      <div className="border-b border-line p-2">
        <label className="flex h-7 items-center gap-1.5 rounded-md border border-line px-2 text-muted focus-within:border-brand-500">
          <Search className="h-3.5 w-3.5" /><input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a filter" className="w-full bg-transparent text-[12.5px] text-ink outline-none" aria-label="Find a filter" />
        </label>
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto pb-6">
        <SavedSearches items={savedSearches} onApply={onApplySaved} onDelete={onDeleteSaved} hidden={!!find} />
        {GROUPS.map((g) => {
          const items = visible.filter((f) => f.group === g.key);
          if (!items.length) return null;
          return (
            <section key={g.key}>
              <h3 className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-muted"><g.icon className="h-3 w-3" />{g.label}</h3>
              {items.map((f) => (
                <FilterRow key={f.key} def={f} value={query.filters[f.key] ?? { include: [], exclude: [] }} open={openKey === f.key}
                  onToggle={() => setOpenKey(openKey === f.key ? null : f.key)} onChange={(v) => setFilter(f.key, v)} label={label} />
              ))}
            </section>
          );
        })}
      </div>
    </aside>
  );
}

function SavedSearches({ items, onApply, onDelete, hidden }: { items: { id: string; name: string; query: any }[]; onApply: (q: any) => void; onDelete: (id: string) => void; hidden: boolean }) {
  const [open, setOpen] = useState(false);
  if (hidden) return null;
  return (
    <div className="border-b border-line">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex h-9 w-full items-center gap-2 px-3 text-[13px] hover:bg-gray-50">
        <Bookmark className="h-3.5 w-3.5 text-muted" /><span className="flex-1 text-left font-medium">Saved searches</span>
        <span className="text-[11px] text-muted tabular-nums">{items.length}</span><ChevronRight className={cn("h-3.5 w-3.5 text-muted transition-transform", open && "rotate-90")} />
      </button>
      {open && <div className="pb-2">
        {!items.length && <p className="px-3 py-1 text-[12px] text-muted">No saved searches yet. Add filters, then press “Save search”.</p>}
        {items.map((s) => (
          <div key={s.id} className="group flex items-center gap-1 px-3 py-1 hover:bg-gray-50">
            <button onClick={() => onApply(s.query)} className="min-w-0 flex-1 truncate text-left text-[12.5px] text-brand-700 hover:underline">{s.name}</button>
            <button onClick={() => onDelete(s.id)} className="rounded p-1 text-muted opacity-0 hover:bg-gray-200 hover:text-red-600 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete saved search ${s.name}`}><Trash2 className="h-3 w-3" /></button>
          </div>))}
      </div>}
    </div>
  );
}

function FilterRow({ def, value, open, onToggle, onChange, label }: { def: FilterDef; value: FilterValue; open: boolean; onToggle: () => void; onChange: (v: FilterValue) => void; label: (k: string, v: string) => string }) {
  const n = value.include.length + value.exclude.length;
  return (
    <div className={cn("border-b border-gray-100", open && "bg-gray-50/70")}>
      <button onClick={onToggle} aria-expanded={open} className="flex h-9 w-full items-center gap-2 px-3 text-[13px] hover:bg-gray-50">
        <span className={cn("flex-1 text-left", n ? "font-semibold text-ink" : "text-ink")}>{def.label}</span>
        {n > 0 && <span className="rounded bg-brand-50 px-1.5 text-[11px] font-semibold text-brand-700 tabular-nums">{n}</span>}
        <ChevronRight className={cn("h-3.5 w-3.5 text-muted transition-transform", open && "rotate-90")} />
      </button>
      {!open && n > 0 && <div className="flex flex-wrap gap-1 px-3 pb-2">
        {value.include.map((v) => <Chip key={"i" + v} text={label(def.key, v)} onRemove={() => onChange({ ...value, include: value.include.filter((x) => x !== v) })} />)}
        {value.exclude.map((v) => <Chip key={"e" + v} text={label(def.key, v)} exclude onRemove={() => onChange({ ...value, exclude: value.exclude.filter((x) => x !== v) })} />)}
      </div>}
      {open && <FilterEditor def={def} value={value} onChange={onChange} label={label} />}
    </div>
  );
}

export function Chip({ text, exclude, onRemove }: { text: string; exclude?: boolean; onRemove: () => void }) {
  return <span className={cn("inline-flex h-[22px] max-w-full items-center gap-1 rounded-md pl-1.5 pr-0.5 text-[12px] ring-1 ring-inset", exclude ? "bg-red-50 text-red-700 ring-red-200 line-through decoration-red-300" : "bg-brand-50 text-brand-700 ring-brand-100")}>
    <span className="truncate">{text}</span>
    <button onClick={onRemove} className="rounded p-0.5 hover:bg-black/5" aria-label={`Remove ${text}`}><X className="h-3 w-3" /></button>
  </span>;
}

function FilterEditor({ def, value, onChange, label }: { def: FilterDef; value: FilterValue; onChange: (v: FilterValue) => void; label: (k: string, v: string) => string }) {
  const [mode, setMode] = useState<"include" | "exclude">("include");
  const [text, setText] = useState("");
  const [remote, setRemote] = useState<Opt[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const excludable = def.excludable !== false;
  const isRemote = def.kind !== "options";

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    if (!isRemote) return;
    let alive = true; setLoading(true);
    const t = setTimeout(() => api<{ options: Opt[] }>(`/api/filters/options?key=${def.key}&q=${encodeURIComponent(text)}`).then((r) => alive && setRemote(r.options)).catch(() => {}).finally(() => alive && setLoading(false)), 180);
    return () => { alive = false; clearTimeout(t); };
  }, [text, def.key, isRemote]);

  const opts: Opt[] = useMemo(() => isRemote ? remote : (def.options ?? []).filter((o) => o.toLowerCase().includes(text.toLowerCase())).map((o) => ({ value: o, label: o })), [isRemote, remote, def.options, text]);
  const state = (v: string) => value.include.includes(v) ? "include" : value.exclude.includes(v) ? "exclude" : null;
  const toggle = (v: string, m = mode) => {
    const inc = value.include.filter((x) => x !== v), exc = value.exclude.filter((x) => x !== v);
    if (state(v) === m) return onChange({ include: inc, exclude: exc });
    onChange(m === "include" ? { include: [...inc, v], exclude: exc } : { include: inc, exclude: [...exc, v] });
  };
  const addTyped = () => { const v = text.trim(); if (!v || def.kind !== "free") return; if (state(v) !== mode) toggle(v); setText(""); };

  return (
    <div className="space-y-2 px-3 pb-3 animate-in">
      {excludable && <div className="grid grid-cols-2 rounded-md bg-gray-200/70 p-0.5 text-[12px]" role="radiogroup" aria-label="Condition">
        {(["include", "exclude"] as const).map((m) => <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
          className={cn("flex h-6 items-center justify-center gap-1 rounded-[5px] font-medium", mode === m ? "bg-white shadow-sm text-ink" : "text-muted")}>
          {m === "include" ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}{m === "include" ? "Is any of" : "Is none of"}</button>)}
      </div>}
      {(value.include.length > 0 || value.exclude.length > 0) && <div className="flex flex-wrap gap-1">
        {value.include.map((v) => <Chip key={"i" + v} text={label(def.key, v)} onRemove={() => toggle(v, "include")} />)}
        {value.exclude.map((v) => <Chip key={"e" + v} text={label(def.key, v)} exclude onRemove={() => toggle(v, "exclude")} />)}
      </div>}
      <label className="flex h-7 items-center gap-1.5 rounded-md border border-line bg-white px-2 focus-within:border-brand-500">
        <Search className="h-3.5 w-3.5 text-muted" />
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTyped(); } }}
          placeholder={def.placeholder ?? `Search ${def.label.toLowerCase()}`} className="w-full bg-transparent text-[12.5px] outline-none" aria-label={`Search ${def.label}`} />
      </label>
      <div className="scrollbar-thin max-h-[200px] overflow-y-auto rounded-md border border-line bg-white py-1" role="listbox" aria-multiselectable>
        {def.kind === "free" && text.trim() && !opts.some((o) => o.value.toLowerCase() === text.trim().toLowerCase()) &&
          <button onClick={addTyped} className="flex w-full items-center gap-2 px-2 py-1 text-left text-[12.5px] text-brand-700 hover:bg-gray-50"><Plus className="h-3 w-3" />{mode === "include" ? "Include" : "Exclude"} “{text.trim()}”</button>}
        {loading && !opts.length && <div className="space-y-1.5 p-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-3.5" />)}</div>}
        {!loading && !opts.length && !(def.kind === "free" && text.trim()) && <p className="px-2 py-1.5 text-[12px] text-muted">{def.key === "lists" ? "No lists yet." : "No matches."}</p>}
        {opts.map((o) => { const s = state(o.value); return (
          <div key={o.value} role="option" aria-selected={!!s} onClick={() => toggle(o.value)} className="flex cursor-pointer items-center gap-2 px-2 py-1 text-[12.5px] hover:bg-gray-50">
            <Checkbox checked={!!s} onCheckedChange={() => toggle(o.value)} className={s === "exclude" ? "data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500" : ""} label={o.label} />
            <span className={cn("min-w-0 flex-1 truncate capitalize-first", s === "exclude" && "text-red-700 line-through")}>{o.label}</span>
            {o.count !== undefined && <span className="text-[11px] text-muted tabular-nums">{o.count.toLocaleString()}</span>}
          </div>); })}
      </div>
      {(value.include.length > 0 || value.exclude.length > 0) && <button onClick={() => onChange({ include: [], exclude: [] })} className="text-[12px] text-muted hover:text-ink hover:underline">Clear {def.label.toLowerCase()}</button>}
    </div>
  );
}
