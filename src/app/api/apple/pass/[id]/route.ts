import { eq } from "drizzle-orm";
import { db, customers, locations, merchants } from "@/db";
import { appleEnabled } from "@/lib/env";
import { buildPass } from "@/lib/apple-wallet";

// Download do .pkpass a partir do botão "Adicionar à Apple Wallet".
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!appleEnabled()) return new Response("Apple Wallet não configurada", { status: 503 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Não encontrado", { status: 404 });

  const [row] = await db()
    .select({ c: customers, m: merchants })
    .from(customers)
    .innerJoin(merchants, eq(customers.merchantId, merchants.id))
    .where(eq(customers.id, id));
  if (!row) return new Response("Não encontrado", { status: 404 });

  const locs = await db().select().from(locations).where(eq(locations.merchantId, row.m.id));
  const buf = await buildPass(row.c, row.m, locs);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="cartao.pkpass"`,
      "Last-Modified": row.c.updatedAt.toUTCString(),
      "Cache-Control": "no-store",
    },
  });
}
