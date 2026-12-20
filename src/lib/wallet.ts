import "server-only";
import { eq } from "drizzle-orm";
import { db, customers, merchants, locations, appleRegistrations } from "@/db";
import { appleEnabled, googleEnabled } from "./env";
import { updateObjectPoints, upsertClass } from "./google-wallet";
import { pushPassUpdate } from "./apple-wallet";

// Chamado (via after()) sempre que o saldo muda. Nunca derruba a ação do caixa.
export async function syncCustomer(customerId: string, notify: boolean) {
  const [row] = await db()
    .select({ c: customers, m: merchants })
    .from(customers)
    .innerJoin(merchants, eq(customers.merchantId, merchants.id))
    .where(eq(customers.id, customerId));
  if (!row) return;

  if (googleEnabled() && row.c.googleObjectCreated) {
    try {
      await updateObjectPoints(row.c, row.m, notify);
    } catch (e) {
      console.error("Google Wallet sync", e);
    }
  }

  if (appleEnabled()) {
    try {
      const regs = await db()
        .select({ token: appleRegistrations.pushToken })
        .from(appleRegistrations)
        .where(eq(appleRegistrations.customerId, customerId));
      await pushPassUpdate(regs.map((r) => r.token));
    } catch (e) {
      console.error("Apple Wallet sync", e);
    }
  }
}

// Chamado quando o lojista muda nome, cor, logo ou unidades.
export async function syncMerchant(merchantId: string) {
  if (!googleEnabled()) return;
  try {
    const [m] = await db().select().from(merchants).where(eq(merchants.id, merchantId));
    if (!m) return;
    const locs = await db().select().from(locations).where(eq(locations.merchantId, merchantId));
    await upsertClass(m, locs);
  } catch (e) {
    console.error("Google Wallet class sync", e);
  }
}
