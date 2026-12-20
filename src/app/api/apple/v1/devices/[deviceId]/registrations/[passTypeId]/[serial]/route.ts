import { and, eq } from "drizzle-orm";
import { db, appleRegistrations } from "@/db";
import { authorizePass } from "@/lib/apple-service";

type Ctx = { params: Promise<{ deviceId: string; passTypeId: string; serial: string }> };

// Registro do aparelho para receber atualizações deste passe.
export async function POST(req: Request, ctx: Ctx) {
  const { deviceId, passTypeId, serial } = await ctx.params;
  const c = await authorizePass(req, passTypeId, serial);
  if (!c) return new Response(null, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { pushToken?: string };
  if (!body.pushToken) return new Response(null, { status: 400 });

  const where = and(eq(appleRegistrations.deviceLibraryId, deviceId), eq(appleRegistrations.customerId, c.id));
  const [existing] = await db().select({ id: appleRegistrations.id }).from(appleRegistrations).where(where);
  if (existing) {
    await db().update(appleRegistrations).set({ pushToken: body.pushToken }).where(where);
    return new Response(null, { status: 200 });
  }
  await db()
    .insert(appleRegistrations)
    .values({ deviceLibraryId: deviceId, pushToken: body.pushToken, customerId: c.id })
    .onConflictDoNothing();
  return new Response(null, { status: 201 });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { deviceId, passTypeId, serial } = await ctx.params;
  const c = await authorizePass(req, passTypeId, serial);
  if (!c) return new Response(null, { status: 401 });
  await db()
    .delete(appleRegistrations)
    .where(and(eq(appleRegistrations.deviceLibraryId, deviceId), eq(appleRegistrations.customerId, c.id)));
  return new Response(null, { status: 200 });
}
