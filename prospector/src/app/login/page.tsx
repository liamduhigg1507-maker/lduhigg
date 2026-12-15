"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function Login() {
  const sp = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [f, setF] = useState({ email: "demo@fieldline.example", password: "demo1234", name: "", workspace: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch(mode === "in" ? "/api/auth/login" : "/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    if (res.ok) { const next = sp.get("next"); location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/people"; }
    else { setErr((await res.json()).error ?? "Something went wrong"); setBusy(false); }
  };
  const input = "h-9 w-full rounded-md border border-line px-3 text-[13px] outline-none focus:border-brand-500";
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#141a22] p-4">
      <form onSubmit={submit} className="w-full max-w-[380px] rounded-xl bg-white p-7 shadow-2xl">
        <div className="mb-6 flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-[#13808a] to-[#0a4a50] font-bold text-white">F</span><span className="text-[17px] font-semibold">Fieldline</span></div>
        <h1 className="text-[18px] font-semibold">{mode === "in" ? "Sign in" : "Create a workspace"}</h1>
        <p className="mb-5 mt-1 text-[13px] text-muted">{mode === "in" ? "Demo account is pre-filled." : "You’ll get 500 enrichment credits to try things out."}</p>
        <div className="space-y-3">
          {mode === "up" && <><input className={input} placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required aria-label="Name" />
            <input className={input} placeholder="Workspace name" value={f.workspace} onChange={(e) => setF({ ...f, workspace: e.target.value })} required aria-label="Workspace" /></>}
          <input className={input} type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required aria-label="Email" />
          <input className={input} type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={mode === "up" ? 8 : 1} aria-label="Password" />
        </div>
        {err && <p className="mt-3 text-[13px] text-red-600" role="alert">{err}</p>}
        <button disabled={busy} className="mt-5 h-9 w-full rounded-md bg-brand-600 text-[13px] font-medium text-white hover:bg-brand-700 disabled:opacity-50">{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create workspace"}</button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(""); setF(mode === "in" ? { email: "", password: "", name: "", workspace: "" } : { ...f, email: "demo@fieldline.example", password: "demo1234" }); }} className="mt-3 w-full text-[12.5px] text-brand-700 hover:underline">
          {mode === "in" ? "New here? Create a workspace" : "Have an account? Sign in"}</button>
        <p className="mt-5 border-t border-line pt-4 text-[11.5px] leading-relaxed text-muted">All people and companies in the demo are fictional. Connect a licensed data provider in Settings to search real records.</p>
      </form>
    </div>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
