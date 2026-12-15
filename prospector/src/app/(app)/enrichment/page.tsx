import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Topbar } from "@/components/shell/topbar";
import { ProvidersPanel } from "@/components/shell/providers-panel";

export default async function Page() {
  const s = (await getSession())!;
  const [org, recent] = await Promise.all([prisma.organization.findUniqueOrThrow({ where: { id: s.orgId } }),
    prisma.enrichmentRecord.findMany({ where: { orgId: s.orgId }, orderBy: { createdAt: "desc" }, take: 25, include: { contact: { select: { firstName: true, lastName: true } } } })]);
  return <><Topbar title="Enrichment" />
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <div className="rounded-xl border border-line bg-white p-4"><div className="text-[22px] font-semibold tabular-nums">{org.credits}</div><div className="text-muted">credits left · 1 credit per contact that gets new data. Select people in <Link className="text-brand-700 underline" href="/people">search</Link> and choose Enrich.</div></div>
      <section><h2 className="mb-2 font-semibold">Data sources</h2><ProvidersPanel /></section>
      <section><h2 className="mb-2 font-semibold">Recent enrichment</h2>
        <div className="overflow-hidden rounded-xl border border-line bg-white">{recent.length ? recent.map((r) => <div key={r.id} className="flex justify-between border-b border-gray-100 px-4 py-2 last:border-0"><span>{r.contact.firstName} {r.contact.lastName} · <span className="capitalize text-muted">{r.status.replace("_", " ")}</span></span><span className="text-muted">{r.provider} · {r.credits} cr · {r.createdAt.toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" })}</span></div>) : <p className="p-6 text-center text-muted">No enrichment runs yet.</p>}</div>
      </section>
    </div></>;
}
