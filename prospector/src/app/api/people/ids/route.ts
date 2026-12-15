import { NextResponse } from "next/server";
import { requireSession, route } from "@/lib/auth";
import { resolveSelection } from "@/lib/selection";
// Resolves "select all" for a query into ids (capped at 10,000) so the client can subtract deselected rows.
export const POST = route(async (req: Request) => {
  const { orgId } = await requireSession();
  return NextResponse.json({ ids: await resolveSelection(await req.json(), orgId) });
});
