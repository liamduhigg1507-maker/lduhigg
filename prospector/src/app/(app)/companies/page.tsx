"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, ArrowDown, ArrowUp } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { QualityBadge } from "@/components/ui/badges";
import { Logo } from "@/components/people/results-table";
import { api, cn, fmtInt, fmtMoney } from "@/lib/utils";
import { INDUSTRIES } from "@/lib/taxonomy";

type S = "name" | "employees" | "revenue" | "foundedYear" | "headcountGrowth";
export default function Companies() {
  const [q, setQ] = useState(""); const [industry, setIndustry] = useState(""); const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ f: S; asc: boolean }>({ f: "employees", asc: false });
  const [data, setData] = useState<{ rows: any[]; total: number } | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); const t = setTimeout(() => api("/api/companies/search", { method: "POST", json: { q, industry: industry ? [industry] : [], page, pageSize: 25, sort: sort.f, asc: sort.asc } }).then(setData).finally(() => setLoading(false)), 200); return () => clearTimeout(t); }, [q, industry, page, sort]);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 25));
  const peopleAt = (name: string) => `/people?page=1&f=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify({ companyName: { include: [name], exclude: [] } })))))}`;
  const H = ({ f, l, r }: { f?: S; l: string; r?: boolean }) => <th className={cn("sticky top-0 h-9 border-b border-line bg-gray-50 px-3 text-[11.5px] font-semibold uppercase tracking-wide text-muted", r && "text-right")}>
    {f ? <button onClick={() => { setSort((s) => ({ f, asc: s.f === f ? !s.asc : f === "name" })); setPage(1); }} className={cn("inline-flex items-center gap-1 hover:text-ink", sort.f === f && "text-ink")}>{l}{sort.f === f && (sort.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</button> : l}</th>;
  return <><Topbar title="Companies" />
    <div className="flex items-center gap-2 border-b border-line bg-white px-3 py-2">
      <label className="flex h-8 w-[360px] items-center gap-2 rounded-md border border-line px-2.5 focus-within:border-brand-500"><Search className="h-3.5 w-3.5 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, domain, keyword or city" className="w-full bg-transparent outline-none" aria-label="Search companies" /></label>
      <select value={industry} onChange={(e) => { setIndustry(e.target.value); setPage(1); }} className="h-8 rounded-md border border-line bg-white px-2" aria-label="Industry"><option value="">All industries</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select>
      <span className="ml-auto text-muted">{data ? `${fmtInt(data.total)} companies` : ""}</span>
    </div>
    <div className="scrollbar-thin flex-1 overflow-auto bg-white">
      <table className="w-full border-separate border-spacing-0 text-[13px]">
        <thead><tr className="text-left"><H f="name" l="Company" /><H l="Industry" /><H f="employees" l="Employees" r /><H f="revenue" l="Revenue" r /><H l="HQ" /><H f="foundedYear" l="Founded" r /><H f="headcountGrowth" l="Growth" r /><H l="Contacts" r /></tr></thead>
        <tbody className={cn(loading && "opacity-50")}>{data?.rows.map((c) => <tr key={c.id} className="hover:bg-gray-50">
          <td className="h-11 border-b border-gray-100 px-3"><div className="flex items-center gap-2"><Logo name={c.name} /><div><div className="font-semibold">{c.name}</div><div className="text-[12px] text-muted">{c.domain}</div></div><QualityBadge q={c.quality} className="ml-1" /></div></td>
          <td className="border-b border-gray-100 px-3">{c.industry}</td><td className="border-b border-gray-100 px-3 text-right tabular-nums">{fmtInt(c.employees)}</td>
          <td className="border-b border-gray-100 px-3 text-right tabular-nums">{fmtMoney(c.revenue)}</td><td className="border-b border-gray-100 px-3">{[c.hqCity, c.hqCountry].filter(Boolean).join(", ")}</td>
          <td className="border-b border-gray-100 px-3 text-right tabular-nums">{c.foundedYear || "—"}</td><td className={cn("border-b border-gray-100 px-3 text-right tabular-nums", c.headcountGrowth < 0 ? "text-red-600" : "text-emerald-700")}>{c.headcountGrowth > 0 ? "+" : ""}{c.headcountGrowth}%</td>
          <td className="border-b border-gray-100 px-3 text-right"><Link href={peopleAt(c.name)} className="text-brand-700 hover:underline">{c.contactCount} people</Link></td></tr>)}
          {data && !data.rows.length && <tr><td colSpan={8} className="p-10 text-center text-muted">No companies match.</td></tr>}
        </tbody>
      </table>
    </div>
    <footer className="flex h-11 items-center justify-end gap-2 border-t border-line bg-white px-3 text-muted">
      <Button size="icon" className="h-7 w-7" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
      Page {page} of {fmtInt(pages)}<Button size="icon" className="h-7 w-7" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
    </footer></>;
}
