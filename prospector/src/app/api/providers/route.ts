import { NextResponse } from "next/server";
import { requireSession, route } from "@/lib/auth";
import { providerStatus, defaultEnricher } from "@/lib/providers";
export const GET = route(async () => { await requireSession(); return NextResponse.json({ providers: providerStatus(), enricher: defaultEnricher().id }); });
