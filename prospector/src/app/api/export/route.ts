import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { resolveSelection } from "@/lib/selection";

const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; };
export const POST = route(async (req: Request) => {
  const { orgId, userId } = await requireSession();
  const ids = await resolveSelection(await req.json(), orgId);
  const rows = await prisma.contact.findMany({ where: { id: { in: ids } }, include: { company: true } });
  const order = new Map(ids.map((id, i) => [id, i]));
  rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const head = ["First name", "Last name", "Title", "Seniority", "Department", "Company", "Website", "Email", "Email status", "Phone", "Phone status", "City", "State", "Country", "Employees", "Industry", "Revenue (USD)", "Prospect score", "Recommendation score", "Data quality", "Source"];
  const lines = rows.map((c) => [c.firstName, c.lastName, c.title, c.seniority, c.department, c.company.name, c.company.domain, c.email, c.emailStatus, c.phone, c.phoneStatus, c.city, c.state, c.country, c.company.employees, c.company.industry, Number(c.company.revenue), c.prospectScore, c.recommendationScore, c.quality, c.source].map(esc).join(","));
  await prisma.contactActivity.createMany({ data: ids.slice(0, 2000).map((contactId) => ({ orgId, userId, contactId, type: "export", detail: "Exported to CSV" })) });
  return new Response([head.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="fieldline-export-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
});
