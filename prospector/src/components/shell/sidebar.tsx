"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, Search, Users, Building2, ListChecks, Send, CheckSquare, Sparkles, BarChart3, Settings, ChevronDown, ChevronsLeft, ChevronsRight, LogOut, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tooltip";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSep, MenuTrigger } from "@/components/ui/menu";

type Item = { href: string; label: string; icon: React.ElementType };
type Group = { label: string; icon: React.ElementType; children: Item[] };
const NAV: (Item | Group)[] = [
  { href: "/home", label: "Home", icon: Home },
  { label: "Search", icon: Search, children: [{ href: "/people", label: "People", icon: Users }, { href: "/companies", label: "Companies", icon: Building2 }] },
  { href: "/lists", label: "Lists", icon: ListChecks },
  { label: "Engage", icon: Send, children: [{ href: "/sequences", label: "Sequences", icon: Send }, { href: "/tasks", label: "Tasks", icon: CheckSquare }] },
  { href: "/enrichment", label: "Enrichment", icon: Sparkles },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export function Sidebar({ user }: { user: { name: string; email: string; org: { name: string; credits: number } } }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ Search: true, Engage: true });
  useEffect(() => { setCollapsed(localStorage.getItem("fl.sidebar") === "1"); }, []);
  const toggle = () => { setCollapsed((c) => { localStorage.setItem("fl.sidebar", c ? "0" : "1"); return !c; }); };
  const active = (h: string) => path === h || path.startsWith(h + "/");

  const link = (it: Item, nested = false) => (
    <Tip key={it.href} label={it.label} disabled={!collapsed}>
      <Link href={it.href} aria-current={active(it.href) ? "page" : undefined}
        className={cn("group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-gray-300 hover:bg-white/8 hover:text-white",
          nested && !collapsed && "pl-7", active(it.href) && "bg-white/12 text-white", collapsed && "justify-center px-0")}>
        <it.icon className={cn("h-4 w-4 shrink-0", active(it.href) ? "text-[#7fd3d9]" : "text-gray-400 group-hover:text-gray-200")} />
        {!collapsed && <span className="truncate">{it.label}</span>}
      </Link>
    </Tip>
  );

  return (
    <aside className={cn("sticky top-0 flex h-screen shrink-0 flex-col bg-[#141a22] text-white transition-[width] duration-150", collapsed ? "w-[56px]" : "w-[220px]")}>
      <Menu>
        <MenuTrigger asChild>
          <button className={cn("m-2 flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-white/8", collapsed && "justify-center")} aria-label="Workspace menu">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#13808a] to-[#0a4a50] text-[13px] font-bold">F</span>
            {!collapsed && <><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{user.org.name}</span><span className="block truncate text-[11px] text-gray-400">Fieldline</span></span><ChevronDown className="h-3.5 w-3.5 text-gray-400" /></>}
          </button>
        </MenuTrigger>
        <MenuContent align="start" className="w-60">
          <MenuLabel>Workspace</MenuLabel>
          <MenuItem><Check className="h-3.5 w-3.5 text-brand-600" />{user.org.name}</MenuItem>
          <MenuSep />
          <div className="px-2 py-1 text-[12px] text-muted">{user.name}<br />{user.email}</div>
          <MenuItem asChild><Link href="/settings"><Settings className="h-3.5 w-3.5" />Settings</Link></MenuItem>
          <MenuItem onSelect={async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; }}><LogOut className="h-3.5 w-3.5" />Sign out</MenuItem>
        </MenuContent>
      </Menu>

      <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-2 pt-1" aria-label="Main">
        {NAV.map((n) => "children" in n ? (
          <div key={n.label}>
            {collapsed ? <div className="my-1 h-px bg-white/10" /> : (
              <button onClick={() => setOpen((o) => ({ ...o, [n.label]: !o[n.label] }))} aria-expanded={open[n.label]}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-gray-300 hover:bg-white/8 hover:text-white">
                <n.icon className="h-4 w-4 text-gray-400" /><span className="flex-1 text-left">{n.label}</span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-gray-500 transition-transform", !open[n.label] && "-rotate-90")} />
              </button>)}
            {(collapsed || open[n.label]) && <div className="space-y-0.5">{n.children.map((c) => link(c, true))}</div>}
          </div>
        ) : link(n))}
      </nav>

      <div className="space-y-0.5 border-t border-white/10 p-2">
        {!collapsed && <div className="mb-1 rounded-md bg-white/5 px-2 py-1.5 text-[11.5px] text-gray-400"><span className="font-semibold text-white tabular-nums">{user.org.credits}</span> enrichment credits</div>}
        {link({ href: "/settings", label: "Settings", icon: Settings })}
        <Tip label={collapsed ? "Expand sidebar" : "Collapse sidebar"} disabled={!collapsed}>
          <button onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={cn("flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] text-gray-400 hover:bg-white/8 hover:text-white", collapsed && "justify-center px-0")}>
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />Collapse</>}
          </button>
        </Tip>
      </div>
    </aside>
  );
}
