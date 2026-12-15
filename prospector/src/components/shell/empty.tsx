import Link from "next/link";
export function NotInBuild({ title, body, links }: { title: string; body: string; links: { href: string; label: string }[] }) {
  return <div className="flex flex-1 items-center justify-center p-8"><div className="max-w-md rounded-xl border border-dashed border-line bg-white p-8 text-center">
    <h2 className="text-[16px] font-semibold">{title}</h2><p className="mt-2 text-muted">{body}</p>
    <div className="mt-4 flex justify-center gap-2">{links.map((l) => <Link key={l.href} href={l.href} className="rounded-md border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-gray-50">{l.label}</Link>)}</div></div></div>;
}
