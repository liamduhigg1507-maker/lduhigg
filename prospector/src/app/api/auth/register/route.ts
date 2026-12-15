import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, route, HttpError } from "@/lib/auth";

export const POST = route(async (req: Request) => {
  const b = z.object({ name: z.string().min(1).max(80), email: z.string().email(), password: z.string().min(8).max(200), workspace: z.string().min(1).max(80) }).parse(await req.json());
  if (await prisma.user.findUnique({ where: { email: b.email.toLowerCase() } })) throw new HttpError(409, "An account with that email already exists");
  const org = await prisma.organization.create({ data: { name: b.workspace } });
  const user = await prisma.user.create({ data: { name: b.name, email: b.email.toLowerCase(), orgId: org.id, passwordHash: await bcrypt.hash(b.password, 10) } });
  await createSession(user.id, org.id);
  return NextResponse.json({ ok: true });
});
