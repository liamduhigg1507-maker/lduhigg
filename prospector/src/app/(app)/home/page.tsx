import Link from "next/link";
import { Users, Building2, ListChecks, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Topbar } from "@/components/shell/topbar";
import { fmtInt } from "@/lib/utils";

export default async function Home() {
  const s = (await getSession())!;
  const [people, companies, saved, lists, searches, org] = await Promise.all([
    prisma.contact.count(), prisma.company.count(), prisma.savedContact.count({ where: { orgId: s.orgId } }), prisma.list.count({ where: { orgId: s.orgId } }),
    prisma.savedSearch.findMany({ where: { userId: s.userId }, orderBy: { createdAt: "desc" }, take: 5 }), prisma.organization.findUniqueOrThrow({ where: { id: s.orgId } }),
  ]);
  const card = "rounded-xl border border-line bg-white p-4";
  return <><Topbar title="Home" />
    <div className="mx-auto w-full max-w-5xl space-y-5 p-6">
      <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-[13px] text-violet-900">You’re looking at <b>synthetic demo data</b>. Every person and company is fictional. Connect a provider or import a CSV in <Link className="underline" href="/settings">Settings</Link>.</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[{ i: Users, l: "People in index", v: people, h: "/people" }, { i: Building2, l: "Companies", v: companies, h: "/companies" }, { i: ListChecks, l: "Saved contacts", v: saved, h: "/people?tab=saved" }, { i: Sparkles, l: "Credits left", v: org.credits, h: "/enrichment" }].map((x) =>
          <Link key={x.l} href={x.h} className={card + " hover:border-brand-500"}><x.i className="h-4 w-4 text-brand-600" /><div className="mt-2 text-[22px] font-semibold tabular-nums">{fmtInt(x.v)}</div><div className="text-muted">{x.l}</div></Link>)}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className={card}><h2 className="mb-2 font-semibold">Your saved searches</h2>{searches.length ? searches.map((s) => <div key={s.id} className="py-1 text-brand-700">{s.name}</div>) : <p className="text-muted">None yet.</p>}<Link href="/people" className="mt-2 inline-block text-[12.5px] text-muted underline">Open people search</Link></div>
        <div className={card}><h2 className="mb-2 font-semibold">Lists</h2><p className="text-muted">{lists} list{lists === 1 ? "" : "s"} in this workspace.</p><Link href="/lists" className="mt-2 inline-block text-[12.5px] text-muted underline">Manage lists</Link></div>
      </div>
    </div></>;
}
