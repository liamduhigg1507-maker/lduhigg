"use client";
import { useState } from "react";
import { Upload, UserPlus } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { ProvidersPanel } from "@/components/shell/providers-panel";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/utils";

export default function Settings() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [m, setM] = useState({ firstName: "", lastName: "", title: "", email: "", phone: "", companyName: "", companyDomain: "", city: "", country: "" });
  const upload = async (file: File) => {
    setBusy(true);
    try { const r = await api("/api/import", { method: "POST", body: await file.text(), headers: { "Content-Type": "text/csv" } }); toast(`Imported ${r.created} contact${r.created === 1 ? "" : "s"}${r.skipped ? ` · ${r.skipped} skipped` : ""}`); }
    catch (e: any) { toast(e.message, "err"); } finally { setBusy(false); }
  };
  const input = "h-8 rounded-md border border-line px-2.5 outline-none focus:border-brand-500";
  return <><Topbar title="Settings" />
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <section><h2 className="mb-1 font-semibold">Data sources</h2><p className="mb-2 text-muted">Records are labelled verified, unverified, enriched or demo depending on where they came from. API keys live only in the server’s environment.</p><ProvidersPanel /></section>
      <section className="rounded-xl border border-line bg-white p-4">
        <h2 className="mb-1 font-semibold">Import CSV</h2>
        <p className="mb-3 text-muted">Columns recognised: first name, last name, title, email, phone, linkedin, city, state, country, company, website, industry, employees. Up to 5,000 rows. Imported contacts are marked unverified.</p>
        <label className="inline-flex"><input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          <span className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-brand-600 px-3 font-medium text-white hover:bg-brand-700"><Upload className="h-3.5 w-3.5" />{busy ? "Importing…" : "Choose CSV file"}</span></label>
      </section>
      <section className="rounded-xl border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Add a contact</h2>
        <form className="grid gap-2 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); try { const r = await api("/api/contacts", { method: "POST", json: m }); toast(r.created ? "Contact added" : "Skipped: that email already exists"); if (r.created) setM({ firstName: "", lastName: "", title: "", email: "", phone: "", companyName: "", companyDomain: "", city: "", country: "" }); } catch (e: any) { toast(e.message, "err"); } }}>
          {(Object.keys(m) as (keyof typeof m)[]).map((k) => <input key={k} className={input} placeholder={k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()) + (k === "firstName" || k === "lastName" ? " *" : "")} required={k === "firstName" || k === "lastName"} type={k === "email" ? "email" : "text"} value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} aria-label={k} />)}
          <Button variant="primary" className="sm:col-span-3 sm:justify-self-start"><UserPlus className="h-3.5 w-3.5" />Add contact</Button>
        </form>
      </section>
    </div></>;
}
