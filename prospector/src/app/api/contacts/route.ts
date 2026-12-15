import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, route } from "@/lib/auth";
import { importPeople } from "@/lib/importer";
import { getProvider } from "@/lib/providers";

const person = z.object({ firstName: z.string().min(1).max(80), lastName: z.string().min(1).max(80), title: z.string().max(120).optional(), email: z.string().email().optional().or(z.literal("")), phone: z.string().max(40).optional(), companyName: z.string().max(120).optional(), companyDomain: z.string().max(120).optional(), city: z.string().max(80).optional(), country: z.string().max(80).optional() });

// Manual entry, or import from a configured provider's people search.
export const POST = route(async (req: Request) => {
  await requireSession();
  const b = await req.json();
  if (b.provider) {
    const p = getProvider(b.provider);
    if (!p?.searchPeople || !p.isConfigured()) return NextResponse.json({ error: `${p?.name ?? "Provider"} is not connected. ${p?.setupHint ?? ""}` }, { status: 412 });
    const params = z.object({ titles: z.array(z.string()).optional(), locations: z.array(z.string()).optional(), keywords: z.string().optional() }).parse(b.params ?? {});
    return NextResponse.json(await (await import("@/lib/importer")).importPeople(await p.searchPeople(params), p.id, "VERIFIED"));
  }
  const data = person.parse(b);
  return NextResponse.json(await importPeople([{ ...data, email: data.email || undefined }], "manual", "UNVERIFIED"));
});
