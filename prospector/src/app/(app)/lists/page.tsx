"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Pencil, Users } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/people/dialogs";

export default function Lists() {
  const [lists, setLists] = useState<{ id: string; name: string; count: number; createdAt: string }[] | null>(null);
  const [name, setName] = useState(""); const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const [del, setDel] = useState<{ id: string; name: string } | null>(null);
  const toast = useToast();
  const load = () => api("/api/lists").then((r) => setLists(r.lists));
  useEffect(() => { load(); }, []);
  const enc = (id: string) => btoa(JSON.stringify({ lists: { include: [id], exclude: [] } }));
  return <><Topbar title="Lists" />
    <div className="mx-auto w-full max-w-4xl p-6">
      <form className="mb-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/lists", { method: "POST", json: { name } }); setName(""); toast("List created"); load(); } catch (e: any) { toast(e.message, "err"); } }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New list name" className="h-8 flex-1 rounded-md border border-line bg-white px-2.5 outline-none focus:border-brand-500" aria-label="New list name" />
        <Button variant="primary" disabled={!name.trim()}><Plus className="h-3.5 w-3.5" />Create list</Button>
      </form>
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {!lists && <div className="space-y-2 p-4"><div className="skeleton h-5" /><div className="skeleton h-5" /></div>}
        {lists?.length === 0 && <p className="p-6 text-center text-muted">No lists yet. Create one here, or select people in search and choose “Add to list”.</p>}
        {lists?.map((l) => <div key={l.id} className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0 hover:bg-gray-50">
          {edit?.id === l.id ? <form className="flex flex-1 gap-2" onSubmit={async (e) => { e.preventDefault(); try { await api(`/api/lists/${l.id}`, { method: "PATCH", json: { name: edit.name } }); setEdit(null); load(); } catch (e: any) { toast(e.message, "err"); } }}>
            <input autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="h-7 flex-1 rounded border border-line px-2" aria-label="List name" /><Button size="sm" variant="primary">Save</Button><Button size="sm" type="button" onClick={() => setEdit(null)}>Cancel</Button></form>
          : <><Link href={`/people?page=1&f=${encodeURIComponent(enc(l.id))}`} className="flex-1 font-medium text-brand-700 hover:underline">{l.name}</Link>
            <span className="flex items-center gap-1 text-muted tabular-nums"><Users className="h-3.5 w-3.5" />{l.count}</span>
            <button onClick={() => setEdit({ id: l.id, name: l.name })} className="rounded p-1.5 text-muted hover:bg-gray-200" aria-label={`Rename ${l.name}`}><Pencil className="h-3.5 w-3.5" /></button>
            <button onClick={() => setDel(l)} className="rounded p-1.5 text-muted hover:bg-gray-200 hover:text-red-600" aria-label={`Delete ${l.name}`}><Trash2 className="h-3.5 w-3.5" /></button></>}
        </div>)}
      </div>
    </div>
    {del && <ConfirmDialog open onOpenChange={(o) => !o && setDel(null)} title={`Delete “${del.name}”?`} body="The list is removed. Contacts stay saved and searchable." confirm="Delete list" danger onConfirm={async () => { await api(`/api/lists/${del.id}`, { method: "DELETE" }); toast("List deleted"); load(); }} />}
  </>;
}
