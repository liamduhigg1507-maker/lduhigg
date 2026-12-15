import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...c: ClassValue[]) => twMerge(clsx(c));
export const fmtInt = (n: number) => new Intl.NumberFormat("en-AU").format(n);
export const fmtMoney = (n: number) => n === 0 ? "—" : n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${n}`;
export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...(init?.json !== undefined ? { "Content-Type": "application/json" } : {}), ...init?.headers }, body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body });
  if (res.status === 401 && typeof window !== "undefined") { window.location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`; }
  if (!res.ok) { let msg = `Request failed (${res.status})`; try { msg = (await res.json()).error ?? msg; } catch {} throw new Error(msg); }
  const ct = res.headers.get("content-type") ?? "";
  return (ct.includes("json") ? res.json() : res.text()) as Promise<T>;
}
