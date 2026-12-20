import { eq } from "drizzle-orm";
import { db, locations, merchants } from "@/db";
import { authorizePass } from "@/lib/apple-service";
import { buildPass } from "@/lib/apple-wallet";

// O iPhone baixa a versão mais recente do passe depois de um push.
export async function GET(req: Request, ctx: { params: Promise<{ passTypeId: string; serial: string }> }) {
  const { passTypeId, serial } = await ctx.params;
  const c = await authorizePass(req, passTypeId, serial);
  if (!c) return new Response(null, { status: 401 });

  const ims = req.headers.get("if-modified-since");
  if (ims && Math.floor(c.updatedAt.getTime() / 1000) <= Math.floor(new Date(ims).getTime() / 1000)) {
    return new Response(null, { status: 304 });
  }

  const [m] = await db().select().from(merchants).where(eq(merchants.id, c.merchantId));
  const locs = await db().select().from(locations).where(eq(locations.merchantId, c.merchantId));
  const buf = await buildPass(c, m, locs);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Last-Modified": c.updatedAt.toUTCString(),
    },
  });
}
