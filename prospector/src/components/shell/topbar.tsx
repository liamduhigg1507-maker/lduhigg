"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Sparkles } from "lucide-react";
import Link from "next/link";

export function Topbar({ title, children }: { title: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-line bg-white px-4">
      <h1 className="text-[15px] font-semibold">{title}</h1>
      {children}
      <form className="ml-auto hidden md:block" onSubmit={(e) => { e.preventDefault(); router.push(`/people?q=${encodeURIComponent(q)}`); }}>
        <label className="flex h-8 w-[280px] items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-muted focus-within:border-brand-500 focus-within:bg-white">
          <Search className="h-3.5 w-3.5" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, titles, companies…" className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-gray-400" aria-label="Global search" />
        </label>
      </form>
      <Link href="/enrichment" className="hidden items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-gray-100 sm:flex"><Sparkles className="h-3.5 w-3.5" />Data sources</Link>
    </header>
  );
}
