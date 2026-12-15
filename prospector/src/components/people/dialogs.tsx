"use client";
import { useEffect, useState } from "react";
import { Plus, Check } from "lucide-react";
import { api, cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({ open, onOpenChange, title, body, confirm, danger, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; body: React.ReactNode; confirm: string; danger?: boolean; onConfirm: () => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  return <Dialog open={open} onOpenChange={onOpenChange} title={title} description={body}
    footer={<><Button onClick={() => onOpenChange(false)}>Cancel</Button><Button variant={danger ? "danger" : "primary"} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onOpenChange(false); } finally { setBusy(false); } }}>{busy ? "Working…" : confirm}</Button></>} />;
}

export function AddToListDialog({ open, onOpenChange, count, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; count: number; onPick: (listId: string, name: string) => Promise<void> }) {
  const [lists, setLists] = useState<{ id: string; name: string; count: number }[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setPicked(null); setName(""); setErr(""); api("/api/lists").then((r) => setLists(r.lists)); } }, [open]);
  const submit = async () => {
    setBusy(true); setErr("");
    try {
      let id = picked, n = lists?.find((l) => l.id === picked)?.name ?? "";
      const same = !id && lists?.find((l) => l.name.toLowerCase() === name.trim().toLowerCase());
      if (same) { id = same.id; n = same.name; }
      if (!id) { const r = await api("/api/lists", { method: "POST", json: { name } }); id = r.list.id; n = name; }
      await onPick(id!, n); onOpenChange(false);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange} title="Add to list" description={`${count.toLocaleString()} contact${count === 1 ? "" : "s"} selected`}
    footer={<><Button onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="primary" disabled={busy || (!picked && !name.trim())} onClick={submit}>{busy ? "Adding…" : "Add to list"}</Button></>}>
    <div className="scrollbar-thin max-h-56 space-y-0.5 overflow-y-auto">
      {!lists && <div className="skeleton h-8" />}
      {lists?.map((l) => <button key={l.id} onClick={() => { setPicked(l.id); setName(""); }} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-gray-50", picked === l.id && "bg-brand-50")}>
        <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", picked === l.id ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300")}>{picked === l.id && <Check className="h-2.5 w-2.5" />}</span>
        <span className="flex-1">{l.name}</span><span className="text-[12px] text-muted tabular-nums">{l.count}</span></button>)}
    </div>
    <div className="mt-3 flex items-center gap-2 border-t border-line pt-3"><Plus className="h-3.5 w-3.5 text-muted" />
      <input value={name} onChange={(e) => { setName(e.target.value); setPicked(null); }} placeholder="Or create a new list" className="h-8 flex-1 rounded-md border border-line px-2 text-[13px] outline-none focus:border-brand-500" aria-label="New list name" /></div>
    {err && <p className="mt-2 text-[12px] text-red-600">{err}</p>}
  </Dialog>;
}

export function SaveSearchDialog({ open, onOpenChange, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; onSave: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setName(""); }, [open]);
  return <Dialog open={open} onOpenChange={onOpenChange} title="Save search" description="Saves the current keywords and filters. Only you can see your saved searches."
    footer={<><Button onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="primary" disabled={busy || !name.trim()} onClick={async () => { setBusy(true); try { await onSave(name.trim()); onOpenChange(false); } finally { setBusy(false); } }}>Save</Button></>}>
    <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sydney café owners" className="h-9 w-full rounded-md border border-line px-2.5 text-[13px] outline-none focus:border-brand-500" aria-label="Search name" />
  </Dialog>;
}
