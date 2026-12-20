import { and, eq, gt } from "drizzle-orm";
import { db, appleRegistrations, customers } from "@/db";

// Lista os passes deste aparelho que mudaram desde a última consulta.
export async function GET(req: Request, ctx: { params: Promise<{ deviceId: string; passTypeId: string }> }) {
  const { deviceId, passTypeId } = await ctx.params;
  if (passTypeId !== process.env.APPLE_PASS_TYPE_ID) return new Response(null, { status: 404 });

  const since = new URL(req.url).searchParams.get("passesUpdatedSince");
  const sinceDate = since && /^\d+$/.test(since) ? new Date(Number(since)) : null;

  const rows = await db()
    .select({ id: customers.id, updatedAt: customers.updatedAt })
    .from(appleRegistrations)
    .innerJoin(customers, eq(appleRegistrations.customerId, customers.id))
    .where(
      and(
        eq(appleRegistrations.deviceLibraryId, deviceId),
        sinceDate ? gt(customers.updatedAt, sinceDate) : undefined,
      ),
    );

  if (rows.length === 0) return new Response(null, { status: 204 });
  const last = Math.max(...rows.map((r) => r.updatedAt.getTime()));
  return Response.json({ serialNumbers: rows.map((r) => r.id), lastUpdated: String(last) });
}
