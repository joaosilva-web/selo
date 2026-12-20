import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, customers, locations, merchants } from "@/db";
import { googleEnabled } from "@/lib/env";
import { ensureObject, saveUrl, upsertClass } from "@/lib/google-wallet";

// Garante a classe da loja e o objeto do cliente, e manda para a tela "Salvar" do Google.
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!googleEnabled()) return new NextResponse("Google Wallet não configurado", { status: 503 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Não encontrado", { status: 404 });

  const [row] = await db()
    .select({ c: customers, m: merchants })
    .from(customers)
    .innerJoin(merchants, eq(customers.merchantId, merchants.id))
    .where(eq(customers.id, id));
  if (!row) return new NextResponse("Não encontrado", { status: 404 });

  try {
    const locs = await db().select().from(locations).where(eq(locations.merchantId, row.m.id));
    await upsertClass(row.m, locs);
    await ensureObject(row.c, row.m);
    if (!row.c.googleObjectCreated) {
      await db().update(customers).set({ googleObjectCreated: true }).where(eq(customers.id, id));
    }
    return NextResponse.redirect(await saveUrl(row.c), 303);
  } catch (e) {
    console.error("Google save", e);
    return new NextResponse("Não foi possível gerar o cartão no Google Wallet agora.", { status: 502 });
  }
}
