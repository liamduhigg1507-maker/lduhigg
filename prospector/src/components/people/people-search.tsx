"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, ChevronDown, ChevronLeft, ChevronRight, Columns3, BookmarkPlus, ListPlus, Download, Sparkles, ListMinus, SlidersHorizontal, ArrowUpDown, SearchX, AlertTriangle, BookmarkMinus } from "lucide-react";
import { DEFAULT_QUERY, FILTER_BY_KEY, FilterValue, PAGE_SIZES, PeopleQuery, SortField, activeFilterCount } from "@/lib/filters";
import { api, cn, fmtInt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Menu, MenuCheckItem, MenuContent, MenuItem, MenuLabel, MenuSep, MenuTrigger } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";
import { Topbar } from "@/components/shell/topbar";
import { FilterPanel, Chip, useLabels } from "./filter-panel";
import { COLUMNS, ColKey, ResultsTable } from "./results-table";
import { ProfileDrawer } from "./profile-drawer";
import { AddToListDialog, ConfirmDialog, SaveSearchDialog } from "./dialogs";
import type { Row, Selection } from "./types";

const enc = (f: object) => btoa(unescape(encodeURIComponent(JSON.stringify(f))));
const dec = (s: string) => { try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch { return {}; } };
const SORTS: { field: SortField; label: string }[] = [
  { field: "recommendationScore", label: "Recommended" }, { field: "prospectScore", label: "Prospect score" }, { field: "name", label: "Name" }, { field: "title", label: "Job title" },
  { field: "company", label: "Company" }, { field: "employees", label: "Employees" }, { field: "revenue", label: "Revenue" }, { field: "industry", label: "Industry" },
  { field: "location", label: "Location" }, { field: "createdAt", label: "Date added" },
];

function readQuery(sp: URLSearchParams): PeopleQuery {
  const f = sp.get("f") ? dec(sp.get("f")!) : {};
  const field = (sp.get("sortByField") as SortField) || DEFAULT_QUERY.sort.field;
  return {
    q: sp.get("q") ?? "", filters: f, tab: (sp.get("tab") as PeopleQuery["tab"]) || "total",
    sort: { field: SORTS.some((s) => s.field === field) || COLUMNS.some((c) => c.sort === field) ? field : DEFAULT_QUERY.sort.field, asc: sp.get("sortAscending") === "true" },
    page: Math.max(1, Number(sp.get("page")) || 1), pageSize: PAGE_SIZES.includes(Number(sp.get("pageSize"))) ? Number(sp.get("pageSize")) : 25,
  };
}
function writeQuery(q: PeopleQuery) {
  const sp = new URLSearchParams();
  sp.set("page", String(q.page)); sp.set("sortAscending", String(q.sort.asc)); sp.set("sortByField", q.sort.field);
  if (q.pageSize !== 25) sp.set("pageSize", String(q.pageSize));
  if (q.tab !== "total") sp.set("tab", q.tab);
  if (q.q) sp.set("q", q.q);
  const clean = Object.fromEntries(Object.entries(q.filters).filter(([, v]) => v.include.length || v.exclude.length));
  if (Object.keys(clean).length) sp.set("f", enc(clean));
  return sp.toString();
}

type Result = { rows: Row[]; total: number; tabs: { total: number; net_new: number; saved: number } };

export function PeopleSearch() {
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const query = useMemo(() => readQuery(new URLSearchParams(sp.toString())), [sp]);
  const setQuery = useCallback((fn: (q: PeopleQuery) => PeopleQuery) => router.replace(`/people?${writeQuery(fn(readQuery(new URLSearchParams(window.location.search))))}`, { scroll: false }), [router]);

  const [data, setData] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [qText, setQText] = useState(query.q);
  const [sel, setSel] = useState<Selection>({ mode: "ids", ids: new Set() });
  const [drawer, setDrawer] = useState<string | null>(null);
  const [drawerVersion, setDrawerVersion] = useState(0);
  const [showFilters, setShowFilters] = useState(true);
  const [hidden, setHidden] = useState<Set<ColKey>>(new Set(["website", "revenue"]));
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<{ id: string; name: string; query: any }[]>([]);
  const [dlg, setDlg] = useState<null | { kind: "list"; target: object; count: number } | { kind: "confirm"; title: string; body: React.ReactNode; confirm: string; danger?: boolean; run: () => Promise<void> } | { kind: "saveSearch" }>(null);
  const { label, refresh: refreshLabels } = useLabels();
  const scroller = useRef<HTMLDivElement>(null);

  // Fetch results whenever the query changes.
  const qKey = JSON.stringify(query);
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true); setError(null);
    fetch("/api/people/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: qKey, signal: ctrl.signal })
      .then(async (r) => { if (r.status === 401) location.href = "/login"; if (!r.ok) throw new Error((await r.json()).error ?? "Search failed"); return r.json(); })
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setLoading(false); } });
    return () => ctrl.abort();
  }, [qKey, reload]);
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [query.page, query.pageSize]);
  useEffect(() => { setQText(query.q); }, [query.q]);
  // A new search clears the selection (but paging keeps it).
  const filterKey = JSON.stringify([query.q, query.filters, query.tab]);
  useEffect(() => { setSel({ mode: "ids", ids: new Set() }); }, [filterKey]);
  useEffect(() => { if (window.innerWidth < 1024) setShowFilters(false); }, []);
  useEffect(() => { api("/api/saved-searches").then((r) => setSaved(r.searches)).catch(() => {}); }, []);
  // Column layout persists per workspace.
  useEffect(() => { api("/api/config?key=peopleTable").then((r) => { if (r.value) { setHidden(new Set(r.value.hidden ?? [])); setWidths(r.value.widths ?? {}); } }).catch(() => {}); }, []);
  const persistTimer = useRef<any>(null);
  const persistLayout = (h: Set<ColKey>, w: Record<string, number>) => { clearTimeout(persistTimer.current); persistTimer.current = setTimeout(() => api("/api/config", { method: "PUT", json: { key: "peopleTable", value: { hidden: [...h], widths: w } } }).catch(() => {}), 500); };
  // Debounced keyword search.
  useEffect(() => { if (qText === query.q) return; const t = setTimeout(() => setQuery((q) => ({ ...q, q: qText, page: 1 })), 350); return () => clearTimeout(t); }, [qText]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / query.pageSize));
  const isSelected = (id: string) => sel.mode === "all" ? !sel.excluded.has(id) : sel.ids.has(id);
  const selCount = sel.mode === "all" ? Math.max(0, Math.min(total, 10_000) - sel.excluded.size) : sel.ids.size;
  const pageSel = rows.filter((r) => isSelected(r.id)).length;
  const pageState: boolean | "indeterminate" = rows.length && pageSel === rows.length ? true : pageSel ? "indeterminate" : false;
  const toggleRow = (id: string, v: boolean) => setSel((s) => {
    if (s.mode === "all") { const ex = new Set(s.excluded); v ? ex.delete(id) : ex.add(id); return { mode: "all", excluded: ex }; }
    const ids = new Set(s.ids); v ? ids.add(id) : ids.delete(id); return { mode: "ids", ids };
  });
  const togglePage = (v: boolean) => rows.forEach((r) => toggleRow(r.id, v));
  const clearSel = () => setSel({ mode: "ids", ids: new Set() });
  const target = (): object => sel.mode === "all" ? (sel.excluded.size ? { query, excluded: [...sel.excluded] } : { query: { ...query, page: 1 } }) : { ids: [...sel.ids] };
  const bulk = async (url: string, method: string, t: any) => {
    if (t.excluded) {
      // Resolve the full query to ids on the server via export-free call, then subtract exclusions.
      const all: string[] = (await api("/api/people/ids", { method: "POST", json: { query: t.query } })).ids;
      const ex = new Set<string>(t.excluded);
      t = { ids: all.filter((id) => !ex.has(id)) };
    }
    return api(url, { method, json: t });
  };

  const refreshAll = () => { setReload((n) => n + 1); setDrawerVersion((n) => n + 1); };
  const doSave = async (t: object, n: number) => { try { const r = await bulk("/api/people/save", "POST", t); toast(r.saved ? `Saved ${fmtInt(r.saved)} contact${r.saved === 1 ? "" : "s"}${r.alreadySaved ? ` · ${r.alreadySaved} already saved` : ""}` : "Already saved"); refreshAll(); } catch (e: any) { toast(e.message, "err"); } };
  const doUnsave = (t: object, n: number) => setDlg({ kind: "confirm", title: `Remove ${fmtInt(n)} saved contact${n === 1 ? "" : "s"}?`, body: "Their notes and CRM stage in this workspace will be deleted. The underlying records stay searchable.", confirm: "Remove", danger: true, run: async () => { const r = await bulk("/api/people/save", "DELETE", t); toast(`Removed ${r.removed} saved contact${r.removed === 1 ? "" : "s"}`); refreshAll(); } });
  const doEnrich = (t: object, n: number) => {
    if (n > 200) return toast("Enrich up to 200 contacts at a time", "err");
    setDlg({ kind: "confirm", title: `Enrich ${fmtInt(n)} contact${n === 1 ? "" : "s"}?`, body: <>This can use up to <b>{fmtInt(n)} credit{n === 1 ? "" : "s"}</b>. Credits are only charged when new data is found.</>, confirm: "Enrich", run: async () => {
      try { const r = await bulk("/api/enrich", "POST", t); toast(`${r.provider}: ${r.success} enriched, ${r.no_match} unchanged${r.not_configured ? `, ${r.not_configured} need a real provider` : ""} · ${r.credits} credit${r.credits === 1 ? "" : "s"} used`); refreshAll(); router.refresh(); }
      catch (e: any) { toast(e.message, "err"); } } });
  };
  const doExport = (t: object, n: number) => setDlg({ kind: "confirm", title: `Export ${fmtInt(n)} contact${n === 1 ? "" : "s"} to CSV?`, body: n > 10_000 ? "Exports are capped at 10,000 rows." : "Download a CSV with contact, company and data-quality columns.", confirm: "Export CSV", run: async () => {
    let tt: any = t; if (tt.excluded) { const all: string[] = (await api("/api/people/ids", { method: "POST", json: { query: tt.query } })).ids; const ex = new Set(tt.excluded); tt = { ids: all.filter((i) => !ex.has(i)) }; }
    const res = await fetch("/api/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tt) });
    if (!res.ok) return toast("Export failed", "err");
    const url = URL.createObjectURL(await res.blob()); const a = document.createElement("a"); a.href = url; a.download = `fieldline-export-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
    toast(`Exported ${fmtInt(n)} contacts`);
  } });
  const listFilter = query.filters.lists?.include ?? [];
  const doRemoveFromList = (t: object, n: number) => {
    const listId = listFilter[0];
    setDlg({ kind: "confirm", title: `Remove ${fmtInt(n)} from “${label("lists", listId)}”?`, body: "The contacts stay in your saved contacts and in other lists.", confirm: "Remove from list", danger: true, run: async () => { const r = await bulk(`/api/lists/${listId}/members`, "DELETE", t); toast(`Removed ${r.removed} from list`); refreshAll(); } });
  };
  const copy = (r: Row) => { navigator.clipboard?.writeText([`${r.firstName} ${r.lastName}`, r.title, r.company.name, r.email ?? "", r.phone ?? "", [r.city, r.country].filter(Boolean).join(", ")].filter(Boolean).join("\n")).then(() => toast("Copied to clipboard"), () => toast("Couldn’t access the clipboard", "err")); };
  const openCompany = (r: Row) => setQuery((q) => ({ ...q, page: 1, filters: { ...q.filters, companyName: { include: [r.company.name], exclude: [] } } }));

  const setFilter = (key: string, v: FilterValue) => setQuery((q) => ({ ...q, page: 1, filters: { ...q.filters, [key]: v } }));
  const chips = Object.entries(query.filters).flatMap(([k, v]) => [...v.include.map((x) => ({ k, x, ex: false })), ...v.exclude.map((x) => ({ k, x, ex: true }))]);
  const nFilters = activeFilterCount(query.filters);
  const sortLabel = SORTS.find((s) => s.field === query.sort.field)?.label ?? COLUMNS.find((c) => c.sort === query.sort.field)?.label;
  const t = target();

  return (
    <>
      <Topbar title="People">
        <nav className="ml-4 flex h-full items-stretch gap-1" role="tablist" aria-label="Result scope">
          {([["total", "Total"], ["net_new", "Net new"], ["saved", "Saved"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={query.tab === k} onClick={() => setQuery((q) => ({ ...q, tab: k, page: 1 }))}
              className={cn("flex items-center gap-1.5 border-b-2 px-2 text-[13px] font-medium", query.tab === k ? "border-brand-600 text-ink" : "border-transparent text-muted hover:text-ink")}>
              {l}<span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", query.tab === k ? "bg-brand-50 text-brand-700" : "bg-gray-100 text-muted")}>{data ? compact(data.tabs[k]) : "…"}</span>
            </button>))}
        </nav>
      </Topbar>
      <div className="flex min-h-0 flex-1" style={{ height: "calc(100vh - 48px)" }}>
        {showFilters && <div className="fixed inset-0 z-30 flex lg:static lg:z-auto">
          <FilterPanel query={query} setFilter={setFilter} label={label} clearAll={() => { setQText(""); setQuery((q) => ({ ...q, q: "", filters: {}, page: 1 })); }}
            savedSearches={saved} onApplySaved={(s) => { setQText(s.q ?? ""); setQuery((q) => ({ ...q, q: s.q ?? "", filters: s.filters ?? {}, page: 1 })); toast("Saved search applied"); }}
            onDeleteSaved={(id) => setDlg({ kind: "confirm", title: "Delete saved search?", body: "This can’t be undone.", confirm: "Delete", danger: true, run: async () => { await api(`/api/saved-searches/${id}`, { method: "DELETE" }); setSaved((s) => s.filter((x) => x.id !== id)); toast("Saved search deleted"); } })}
            onSaveSearch={() => setDlg({ kind: "saveSearch" })} />
          <button aria-label="Close filters" className="flex-1 bg-black/30 lg:hidden" onClick={() => setShowFilters(false)} />
        </div>}
        <section className="flex min-w-0 flex-1 flex-col bg-white">
          {/* Search + toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <Button variant={showFilters ? "secondary" : "outline"} size="md" onClick={() => setShowFilters((s) => !s)} aria-pressed={showFilters}>
              <SlidersHorizontal className="h-3.5 w-3.5" />{showFilters ? "Hide filters" : "Show filters"}{nFilters > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] text-white">{nFilters}</span>}
            </Button>
            <label className="flex h-8 min-w-[220px] flex-1 items-center gap-2 rounded-md border border-line px-2.5 focus-within:border-brand-500 md:max-w-[420px]">
              <Search className="h-3.5 w-3.5 text-muted" />
              <input value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Search name, title, company, keyword, industry or location" className="w-full bg-transparent text-[13px] outline-none placeholder:text-gray-400" aria-label="Search people" />
              {qText && <button onClick={() => setQText("")} aria-label="Clear search" className="text-muted hover:text-ink"><X className="h-3.5 w-3.5" /></button>}
            </label>
            <div className="ml-auto flex items-center gap-1.5">
              <Menu>
                <MenuTrigger asChild><Button><ArrowUpDown className="h-3.5 w-3.5" /><span className="hidden sm:inline">{sortLabel}</span><span className="text-muted">{query.sort.asc ? "↑" : "↓"}</span></Button></MenuTrigger>
                <MenuContent className="w-52">
                  <MenuLabel>Sort by</MenuLabel>
                  {SORTS.map((s) => <MenuCheckItem key={s.field} checked={query.sort.field === s.field} onCheckedChange={() => setQuery((q) => ({ ...q, page: 1, sort: { field: s.field, asc: q.sort.field === s.field ? q.sort.asc : ["name", "title", "company", "industry", "location"].includes(s.field) } }))}>{s.label}</MenuCheckItem>)}
                  <MenuSep />
                  <MenuCheckItem checked={!query.sort.asc} onCheckedChange={() => setQuery((q) => ({ ...q, page: 1, sort: { ...q.sort, asc: false } }))}>Descending</MenuCheckItem>
                  <MenuCheckItem checked={query.sort.asc} onCheckedChange={() => setQuery((q) => ({ ...q, page: 1, sort: { ...q.sort, asc: true } }))}>Ascending</MenuCheckItem>
                </MenuContent>
              </Menu>
              <Menu>
                <MenuTrigger asChild><Button aria-label="Columns"><Columns3 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Columns</span></Button></MenuTrigger>
                <MenuContent className="w-52">
                  <MenuLabel>Visible columns</MenuLabel>
                  {COLUMNS.map((c) => <MenuCheckItem key={c.key} disabled={c.key === "name"} checked={!hidden.has(c.key)} onSelect={(e) => e.preventDefault()}
                    onCheckedChange={(v) => { const h = new Set(hidden); v ? h.delete(c.key) : h.add(c.key); setHidden(h); persistLayout(h, widths); }}>{c.label}</MenuCheckItem>)}
                  <MenuSep />
                  <MenuItem onSelect={() => { const h = new Set<ColKey>(["website", "revenue"]); setHidden(h); setWidths({}); persistLayout(h, {}); }}>Reset layout</MenuItem>
                </MenuContent>
              </Menu>
            </div>
          </div>

          {/* Selection / bulk bar */}
          <div className="flex min-h-[44px] flex-wrap items-center gap-1.5 border-b border-line bg-gray-50/60 px-3 py-1.5">
            <Menu>
              <div className="flex h-7 items-center gap-1 rounded-md border border-line bg-white pl-2">
                <Checkbox checked={selCount === 0 ? false : sel.mode === "all" && !sel.excluded.size ? true : "indeterminate"} onCheckedChange={(v) => v ? togglePage(true) : clearSel()} label="Select this page" />
                <MenuTrigger asChild><button className="flex h-full items-center rounded-r-md px-1 hover:bg-gray-50" aria-label="Selection options"><ChevronDown className="h-3.5 w-3.5 text-muted" /></button></MenuTrigger>
              </div>
              <MenuContent align="start">
                <MenuItem onSelect={() => togglePage(true)}>Select this page ({rows.length})</MenuItem>
                <MenuItem onSelect={() => setSel({ mode: "all", excluded: new Set() })} disabled={!total}>Select all {fmtInt(Math.min(total, 10_000))}{total > 10_000 ? " (max)" : ""}</MenuItem>
                <MenuSep /><MenuItem onSelect={clearSel} disabled={!selCount}>Clear selection</MenuItem>
              </MenuContent>
            </Menu>
            {selCount > 0 ? <>
              <span className="mx-1 text-[13px] font-medium tabular-nums">{fmtInt(selCount)} selected</span>
              {sel.mode === "ids" && pageState === true && total > rows.length && <button onClick={() => setSel({ mode: "all", excluded: new Set() })} className="text-[12.5px] text-brand-700 hover:underline">Select all {fmtInt(Math.min(total, 10_000))}</button>}
              <span className="mx-1 h-5 w-px bg-line" />
              <Button size="sm" onClick={() => doSave(t, selCount)}><BookmarkPlus className="h-3.5 w-3.5" />Save</Button>
              <Button size="sm" onClick={() => setDlg({ kind: "list", target: t, count: selCount })}><ListPlus className="h-3.5 w-3.5" />Add to list</Button>
              <Button size="sm" onClick={() => doExport(t, selCount)}><Download className="h-3.5 w-3.5" />Export CSV</Button>
              <Button size="sm" onClick={() => doEnrich(t, selCount)}><Sparkles className="h-3.5 w-3.5" />Enrich</Button>
              {listFilter.length === 1 && <Button size="sm" onClick={() => doRemoveFromList(t, selCount)}><ListMinus className="h-3.5 w-3.5" />Remove from list</Button>}
              {query.tab === "saved" && <Button size="sm" onClick={() => doUnsave(t, selCount)}><BookmarkMinus className="h-3.5 w-3.5" />Unsave</Button>}
              <button onClick={clearSel} className="ml-1 text-[12.5px] text-muted hover:text-ink">Clear</button>
            </> : <span className="ml-1 text-[12.5px] text-muted">{loading && !data ? "Searching…" : <><b className="text-ink tabular-nums">{fmtInt(total)}</b> {total === 1 ? "person" : "people"}{query.q && <> matching “{query.q}”</>}</>}</span>}
            {chips.length > 0 && <div className="ml-auto flex max-w-full flex-wrap items-center gap-1">
              {chips.slice(0, 6).map((c) => <Chip key={c.k + c.x + c.ex} exclude={c.ex} text={`${FILTER_BY_KEY[c.k]?.label}: ${label(c.k, c.x)}`} onRemove={() => { const v = query.filters[c.k]; setFilter(c.k, c.ex ? { ...v, exclude: v.exclude.filter((y) => y !== c.x) } : { ...v, include: v.include.filter((y) => y !== c.x) }); }} />)}
              {chips.length > 6 && <span className="text-[12px] text-muted">+{chips.length - 6} more</span>}
            </div>}
          </div>

          {/* Table */}
          <div ref={scroller} className="scrollbar-thin relative min-h-0 flex-1 overflow-auto">
            {error ? <State icon={AlertTriangle} title="Search failed" body={error} action={<Button onClick={() => setReload((n) => n + 1)}>Try again</Button>} />
              : !loading && !rows.length ? <State icon={SearchX} title="No people match these filters" body="Try removing a filter, widening a location, or switching include to exclude." action={nFilters || query.q ? <Button onClick={() => { setQText(""); setQuery((q) => ({ ...q, q: "", filters: {}, page: 1 })); }}>Clear all filters</Button> : undefined} />
              : <ResultsTable rows={rows} loading={loading} hidden={hidden} widths={widths} pageSize={query.pageSize}
                  setWidth={(k, w) => setWidths((cur) => { const n = { ...cur, [k]: w }; persistLayout(hidden, n); return n; })}
                  sort={query.sort} onSort={(f) => setQuery((q) => ({ ...q, page: 1, sort: { field: f, asc: q.sort.field === f ? !q.sort.asc : ["name", "title", "company", "website", "email", "location", "industry"].includes(f) } }))}
                  isSelected={isSelected} toggleRow={toggleRow} pageState={pageState} togglePage={togglePage} activeId={drawer}
                  actions={{ view: (r) => setDrawer(r.id), save: (r) => doSave({ ids: [r.id] }, 1), addToList: (r) => setDlg({ kind: "list", target: { ids: [r.id] }, count: 1 }), copy, openCompany, enrich: (r) => doEnrich({ ids: [r.id] }, 1) }} />}
          </div>

          {/* Pagination */}
          <footer className="flex h-11 shrink-0 items-center gap-3 border-t border-line px-3 text-[12.5px] text-muted">
            <span className="tabular-nums">{total ? `${fmtInt((query.page - 1) * query.pageSize + 1)}–${fmtInt(Math.min(query.page * query.pageSize, total))} of ${fmtInt(total)}` : "0 results"}</span>
            <label className="ml-auto flex items-center gap-1.5">Rows
              <select value={query.pageSize} onChange={(e) => setQuery((q) => ({ ...q, page: 1, pageSize: Number(e.target.value) }))} className="h-7 rounded-md border border-line bg-white px-1.5 text-ink" aria-label="Rows per page">
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <div className="flex items-center gap-1">
              <Button size="icon" className="h-7 w-7" disabled={query.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
              <span className="flex items-center gap-1">Page<input key={query.page} defaultValue={query.page} aria-label="Page number" className="h-7 w-12 rounded-md border border-line text-center text-ink tabular-nums"
                onKeyDown={(e) => { if (e.key === "Enter") { const n = Math.min(pages, Math.max(1, Number((e.target as HTMLInputElement).value) || 1)); setQuery((q) => ({ ...q, page: n })); } }} />of {fmtInt(pages)}</span>
              <Button size="icon" className="h-7 w-7" disabled={query.page >= pages} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </footer>
        </section>
      </div>

      {drawer && <ProfileDrawer id={drawer} version={drawerVersion} onClose={() => setDrawer(null)} onOpen={setDrawer} onCopy={copy}
        onSave={(id) => doSave({ ids: [id] }, 1)} onAddToList={(id) => setDlg({ kind: "list", target: { ids: [id] }, count: 1 })} onEnrich={(id) => doEnrich({ ids: [id] }, 1)} />}

      <AddToListDialog open={dlg?.kind === "list"} onOpenChange={(o) => !o && setDlg(null)} count={dlg?.kind === "list" ? dlg.count : 0}
        onPick={async (id, name) => { const r = await bulk(`/api/lists/${id}/members`, "POST", (dlg as any).target); toast(`Added ${fmtInt(r.added)} to “${name}”${r.alreadyInList ? ` · ${r.alreadyInList} already there` : ""}`); refreshLabels(); refreshAll(); }} />
      {dlg?.kind === "confirm" && <ConfirmDialog open onOpenChange={(o) => !o && setDlg(null)} title={dlg.title} body={dlg.body} confirm={dlg.confirm} danger={dlg.danger} onConfirm={async () => { try { await dlg.run(); } catch (e: any) { toast(e.message, "err"); } }} />}
      <SaveSearchDialog open={dlg?.kind === "saveSearch"} onOpenChange={(o) => !o && setDlg(null)} onSave={async (name) => {
        try { const r = await api("/api/saved-searches", { method: "POST", json: { name, query: { q: query.q, filters: query.filters } } }); setSaved((s) => [r.search, ...s]); toast(`Saved “${name}”`); } catch (e: any) { toast(e.message, "err"); } }} />
    </>
  );
}
const compact = (n: number) => n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}K` : fmtInt(n);
function State({ icon: I, title, body, action }: { icon: React.ElementType; title: string; body: string; action?: React.ReactNode }) {
  return <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 p-8 text-center"><span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"><I className="h-5 w-5 text-muted" /></span><h2 className="text-[15px] font-semibold">{title}</h2><p className="max-w-sm text-muted">{body}</p>{action && <div className="mt-2">{action}</div>}</div>;
}
