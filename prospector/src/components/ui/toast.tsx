"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
type Toast = { id: number; msg: string; kind: "ok" | "err" };
const Ctx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, set] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    set((t) => [...t, { id, msg, kind }]);
    setTimeout(() => set((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return <Ctx.Provider value={push}>{children}
    <div className="fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 flex-col gap-2" role="status" aria-live="polite">
      {items.map((t) => <div key={t.id} className="flex items-center gap-2 rounded-lg bg-gray-900 px-3.5 py-2.5 text-[13px] text-white shadow-xl animate-in">
        {t.kind === "ok" ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-red-400" />}{t.msg}
        <button className="ml-2 opacity-60 hover:opacity-100" onClick={() => set((x) => x.filter((y) => y.id !== t.id))} aria-label="Dismiss"><X className="h-3.5 w-3.5" /></button></div>)}
    </div>
  </Ctx.Provider>;
}
