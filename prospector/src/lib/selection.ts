import "server-only";
import { prisma } from "./db";
import { buildOrderBy, buildWhere, MAX_BULK, parseQuery, selectionSchema } from "./search";

export async function resolveSelection(raw: unknown, orgId: string): Promise<string[]> {
  const sel = selectionSchema.parse(raw);
  if ("ids" in sel) return sel.ids;
  const q = parseQuery(sel.query);
  const rows = await prisma.contact.findMany({ where: buildWhere(q, orgId), orderBy: buildOrderBy(q), select: { id: true }, take: Math.min(sel.limit ?? MAX_BULK, MAX_BULK) });
  return rows.map((r) => r.id);
}
