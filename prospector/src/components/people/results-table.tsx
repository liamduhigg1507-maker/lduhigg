"use client";
import { useCallback, useRef } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, MoreHorizontal, Eye, BookmarkPlus, ListPlus, Copy, Building2, Sparkles, Mail, Phone, Lock, BookmarkCheck } from "lucide-react";
import { cn, fmtInt, fmtMoney } from "@/lib/utils";
import type { SortField } from "@/lib/filters";
import { Checkbox } from "@/components/ui/checkbox";
import { Menu, MenuContent, MenuItem, MenuSep, MenuTrigger } from "@/components/ui/menu";
import { QualityBadge, Score, StatusDot } from "@/components/ui/badges";
import type { Row } from "./types";

export type ColKey = "name" | "title" | "company" | "website" | "email" | "phone" | "location" | "employees" | "industry" | "revenue" | "prospectScore" | "recommendationScore";
export const COLUMNS: { key: ColKey; label: string; sort?: SortField; width: number; align?: "right" }[] = [
  { key: "name", label: "Name", sort: "name", width: 220 },
  { key: "title", label: "Job title", sort: "title", width: 200 },
  { key: "company", label: "Company", sort: "company", width: 190 },
  { key: "website", label: "Website", sort: "website", width: 170 },
  { key: "email", label: "Email", sort: "email", width: 230 },
  { key: "phone", label: "Phone", sort: "phone", width: 150 },
  { key: "location", label: "Location", sort: "location", width: 170 },
  { key: "employees", label: "Employees", sort: "employees", width: 105, align: "right" },
  { key: "industry", label: "Industry", sort: "industry", width: 160 },
  { key: "revenue", label: "Revenue", sort: "revenue", width: 100, align: "right" },
  { key: "prospectScore", label: "Prospect score", sort: "prospectScore", width: 130 },
  { key: "recommendationScore", label: "Recommended", sort: "recommendationScore", width: 130 },
];

export type RowActions = {
  view: (r: Row) => void; save: (r: Row) => void; addToList: (r: Row) => void; copy: (r: Row) => void; openCompany: (r: Row) => void; enrich: (r: Row) => void;
};

export function ResultsTable({ rows, loading, hidden, widths, setWidth, sort, onSort, isSelected, toggleRow, pageState, togglePage, activeId, actions, pageSize }: {
  rows: Row[]; loading: boolean; hidden: Set<ColKey>; widths: Record<string, number>; setWidth: (k: ColKey, w: number) => void;
  sort: { field: SortField; asc: boolean }; onSort: (f: SortField) => void; isSelected: (id: string) => boolean; toggleRow: (id: string, v: boolean) => void;
  pageState: boolean | "indeterminate"; togglePage: (v: boolean) => void; activeId: string | null; actions: RowActions; pageSize: number;
}) {
  const cols = COLUMNS.filter((c) => !hidden.has(c.key));
  const drag = useRef<{ key: ColKey; x: number; w: number } | null>(null);
  const startResize = useCallback((e: React.PointerEvent, key: ColKey, w: number) => {
    e.preventDefault(); e.stopPropagation();
    drag.current = { key, x: e.clientX, w };
    const move = (ev: PointerEvent) => { if (drag.current) setWidth(drag.current.key, Math.max(80, Math.min(480, drag.current.w + ev.clientX - drag.current.x))); };
    const up = () => { drag.current = null; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.cursor = ""; };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); document.body.style.cursor = "col-resize";
  }, [setWidth]);
  const w = (c: (typeof COLUMNS)[number]) => widths[c.key] ?? c.width;
  const total = 40 + cols.reduce((s, c) => s + w(c), 0) + 52;

  return (
    <table className="border-separate border-spacing-0 text-[13px]" style={{ width: total, minWidth: "100%", tableLayout: "fixed" }} aria-busy={loading}>
      <colgroup><col style={{ width: 40 }} />{cols.map((c) => <col key={c.key} style={{ width: w(c) }} />)}<col style={{ width: 52 }} /></colgroup>
      <thead>
        <tr className="text-left">
          <th className="sticky left-0 top-0 z-20 h-9 border-b border-line bg-gray-50 pl-3"><Checkbox checked={pageState} onCheckedChange={togglePage} label="Select all on this page" /></th>
          {cols.map((c, i) => (
            <th key={c.key} scope="col" aria-sort={sort.field === c.sort ? (sort.asc ? "ascending" : "descending") : undefined}
              className={cn("group sticky top-0 z-10 h-9 border-b border-line bg-gray-50 px-3 text-[11.5px] font-semibold uppercase tracking-wide text-muted", i === 0 && "left-10 z-20 border-r border-r-gray-100")}>
              <button onClick={() => c.sort && onSort(c.sort)} className={cn("flex w-full items-center gap-1 truncate hover:text-ink", c.align === "right" && "justify-end", sort.field === c.sort && "text-ink")}>
                {c.label}
                {c.sort && (sort.field === c.sort ? (sort.asc ? <ArrowUp className="h-3 w-3 shrink-0" /> : <ArrowDown className="h-3 w-3 shrink-0" />) : <ChevronsUpDown className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-50" />)}
              </button>
              <span onPointerDown={(e) => startResize(e, c.key, w(c))} role="separator" aria-label={`Resize ${c.label}`} className="absolute right-0 top-1.5 bottom-1.5 w-2 cursor-col-resize border-r-2 border-transparent hover:border-brand-500" />
            </th>
          ))}
          <th className="sticky right-0 top-0 z-20 border-b border-line bg-gray-50"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {loading && !rows.length && Array.from({ length: Math.min(pageSize, 14) }).map((_, i) => (
          <tr key={i}><td className="h-[46px] border-b border-gray-100 pl-3"><div className="skeleton h-3.5 w-3.5" /></td>
            {cols.map((c) => <td key={c.key} className="border-b border-gray-100 px-3"><div className="skeleton h-3" style={{ width: `${40 + ((i * 7 + c.key.length * 11) % 50)}%` }} /></td>)}<td className="border-b border-gray-100" /></tr>
        ))}
        {rows.map((r) => {
          const sel = isSelected(r.id);
          const bg = activeId === r.id ? "bg-brand-50" : sel ? "bg-[#f3f9f9]" : "bg-white group-hover/row:bg-gray-50";
          return (
            <tr key={r.id} onClick={() => actions.view(r)} className={cn("group/row cursor-pointer", loading && "opacity-50")}>
              <td className={cn("sticky left-0 z-[5] h-[46px] border-b border-gray-100 pl-3", bg)}><Checkbox checked={sel} onCheckedChange={(v) => toggleRow(r.id, v)} label={`Select ${r.firstName} ${r.lastName}`} /></td>
              {cols.map((c, i) => <td key={c.key} className={cn("border-b border-gray-100 px-3 truncate", bg, i === 0 && "sticky left-10 z-[5] border-r border-r-gray-100", c.align === "right" && "text-right tabular-nums")}><Cell col={c.key} r={r} onCompany={() => actions.openCompany(r)} /></td>)}
              <td className={cn("sticky right-0 z-[5] border-b border-gray-100 pr-2 text-right", bg)} onClick={(e) => e.stopPropagation()}>
                <Menu>
                  <MenuTrigger asChild><button className="rounded-md p-1.5 text-muted hover:bg-gray-200 hover:text-ink data-[state=open]:bg-gray-200" aria-label={`Actions for ${r.firstName} ${r.lastName}`}><MoreHorizontal className="h-4 w-4" /></button></MenuTrigger>
                  <MenuContent>
                    <MenuItem onSelect={() => actions.view(r)}><Eye className="h-3.5 w-3.5" />View profile</MenuItem>
                    <MenuItem onSelect={() => actions.save(r)} disabled={!!r.savedStage}>{r.savedStage ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}{r.savedStage ? "Saved" : "Save prospect"}</MenuItem>
                    <MenuItem onSelect={() => actions.addToList(r)}><ListPlus className="h-3.5 w-3.5" />Add to list</MenuItem>
                    <MenuItem onSelect={() => actions.copy(r)}><Copy className="h-3.5 w-3.5" />Copy details</MenuItem>
                    <MenuItem onSelect={() => actions.openCompany(r)}><Building2 className="h-3.5 w-3.5" />Open company</MenuItem>
                    <MenuSep />
                    <MenuItem onSelect={() => actions.enrich(r)}><Sparkles className="h-3.5 w-3.5" />Enrich contact <span className="ml-auto text-[11px] text-muted">1 credit</span></MenuItem>
                  </MenuContent>
                </Menu>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Cell({ col, r, onCompany }: { col: ColKey; r: Row; onCompany: () => void }) {
  switch (col) {
    case "name": return <div className="flex min-w-0 items-center gap-2.5">
      <Avatar name={`${r.firstName} ${r.lastName}`} />
      <div className="min-w-0"><div className="flex items-center gap-1.5"><span className="truncate font-semibold text-ink group-hover/row:text-brand-700">{r.firstName} {r.lastName}</span>{r.savedStage && <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-label="Saved" />}</div>
        <div className="mt-0.5"><QualityBadge q={r.quality} /></div></div></div>;
    case "title": return <span title={r.title}>{r.title || <Dim />}</span>;
    case "company": return <button onClick={(e) => { e.stopPropagation(); onCompany(); }} className="flex max-w-full items-center gap-2 hover:underline"><Logo name={r.company.name} /><span className="truncate">{r.company.name}</span></button>;
    case "website": return r.company.domain ? <span className="text-muted">{r.company.domain}</span> : <Dim />;
    case "email": return r.email ? <span className="flex items-center gap-1.5"><StatusDot status={r.emailStatus} /><span className="truncate" title={`${r.email} (${r.emailStatus})`}>{r.email}</span></span>
      : <span className="flex items-center gap-1.5 text-muted"><Lock className="h-3 w-3" />{r.emailStatus === "unavailable" ? "Not available" : "Hidden"}</span>;
    case "phone": return r.phone ? <span className="flex items-center gap-1.5 tabular-nums"><Phone className="h-3 w-3 text-muted" />{r.phone}</span> : <span className="text-muted capitalize">{r.phoneStatus === "requested" ? "Requested" : "Not available"}</span>;
    case "location": return <span className="text-ink">{[r.city, r.state, r.country].filter(Boolean).join(", ")}</span>;
    case "employees": return <>{r.company.employees ? fmtInt(r.company.employees) : <Dim />}</>;
    case "industry": return <>{r.company.industry}</>;
    case "revenue": return <>{fmtMoney(r.company.revenue)}</>;
    case "prospectScore": return <Score value={r.prospectScore} />;
    case "recommendationScore": return <Score value={r.recommendationScore} />;
  }
}
const Dim = () => <span className="text-gray-300">—</span>;
const HUES = [172, 200, 220, 260, 330, 20, 40, 140];
export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const h = HUES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % HUES.length];
  const init = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return <span className="flex shrink-0 items-center justify-center rounded-full font-semibold" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${h} 55% 92%)`, color: `hsl(${h} 45% 32%)` }} aria-hidden>{init}</span>;
}
export function Logo({ name, size = 20 }: { name: string; size?: number }) {
  const h = HUES[[...name].reduce((s, c) => s + c.charCodeAt(0) * 3, 0) % HUES.length];
  return <span className="flex shrink-0 items-center justify-center rounded-[5px] font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.5, background: `hsl(${h} 40% 45%)` }} aria-hidden>{name[0]}</span>;
}
