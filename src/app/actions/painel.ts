"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db, customers, events, locations, merchants } from "@/db";
import { requireMerchant } from "@/lib/session";
import { syncCustomer, syncMerchant } from "@/lib/wallet";
import { blobEnabled, deleteStoredLogo, storeLogo, validateLogo } from "@/lib/logo";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CaixaCustomer = {
  id: string;
  name: string;
  stamps: number;
  stampsRequired: number;
  rewardsRedeemed: number;
  rewardText: string;
};

export type CaixaResult = { customer?: CaixaCustomer; error?: string; message?: string };

function toCaixa(c: typeof customers.$inferSelect, m: typeof merchants.$inferSelect): CaixaCustomer {
  return {
    id: c.id,
    name: c.name,
    stamps: c.stamps,
    stampsRequired: m.stampsRequired,
    rewardsRedeemed: c.rewardsRedeemed,
    rewardText: m.rewardText,
  };
}

// Aceita o UUID lido do QR ou o código curto de 8 caracteres digitado.
export async function lookupCustomer(code: string): Promise<CaixaResult> {
  const m = await requireMerchant();
  const clean = code.trim();
  let where;
  if (UUID.test(clean)) {
    where = and(eq(customers.merchantId, m.id), eq(customers.id, clean.toLowerCase()));
  } else {
    const short = clean.replace(/[^0-9a-f]/gi, "").toLowerCase();
    if (short.length < 6) return { error: "Código inválido" };
    where = and(
      eq(customers.merchantId, m.id),
      sql`replace(${customers.id}::text, '-', '') like ${short + "%"}`,
    );
  }
  const found = await db().select().from(customers).where(where).limit(2);
  if (found.length === 0) return { error: "Cartão não encontrado nesta loja" };
  if (found.length > 1) return { error: "Código ambíguo, escaneie o QR" };
  return { customer: toCaixa(found[0], m) };
}

export async function addStamp(customerId: string): Promise<CaixaResult> {
  const m = await requireMerchant();
  const [c] = await db()
    .update(customers)
    .set({
      stamps: sql`${customers.stamps} + 1`,
      totalStamps: sql`${customers.totalStamps} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(customers.id, customerId), eq(customers.merchantId, m.id)))
    .returning();
  if (!c) return { error: "Cartão não encontrado" };
  await db().insert(events).values({ merchantId: m.id, customerId: c.id, type: "stamp" });
  after(() => syncCustomer(c.id, true));
  revalidatePath("/painel");
  const ready = c.stamps >= m.stampsRequired;
  return {
    customer: toCaixa(c, m),
    message: ready ? "Selo adicionado. O prêmio já pode ser resgatado!" : "Selo adicionado",
  };
}

export async function redeemReward(customerId: string): Promise<CaixaResult> {
  const m = await requireMerchant();
  // A condição no WHERE evita resgate duplo em cliques simultâneos.
  const [c] = await db()
    .update(customers)
    .set({
      stamps: sql`${customers.stamps} - ${m.stampsRequired}`,
      rewardsRedeemed: sql`${customers.rewardsRedeemed} + 1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(customers.id, customerId),
        eq(customers.merchantId, m.id),
        gte(customers.stamps, m.stampsRequired),
      ),
    )
    .returning();
  if (!c) return { error: "Selos insuficientes para resgatar" };
  await db().insert(events).values({ merchantId: m.id, customerId: c.id, type: "redeem" });
  after(() => syncCustomer(c.id, true));
  revalidatePath("/painel");
  return { customer: toCaixa(c, m), message: `Prêmio resgatado: ${m.rewardText}` };
}

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  stampsRequired: z.coerce.number().int().min(2).max(50),
  rewardText: z.string().trim().min(2).max(80),
});

export async function saveSettings(formData: FormData) {
  const m = await requireMerchant();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/painel/config?erro=dados");
  await db().update(merchants).set(parsed.data).where(eq(merchants.id, m.id));
  after(() => syncMerchant(m.id));
  revalidatePath("/painel", "layout");
  redirect("/painel/config?salvo=1");
}

export type LogoState = { error?: string; ok?: boolean } | undefined;

export async function uploadLogo(_: LogoState, formData: FormData): Promise<LogoState> {
  const m = await requireMerchant();
  if (!blobEnabled()) return { error: "O armazenamento de imagens não está configurado" };
  const file = formData.get("logo");
  const invalid = validateLogo(file);
  if (invalid) return { error: invalid };
  let url: string;
  try {
    url = await storeLogo(file as File, m.id);
  } catch (e) {
    console.error("upload logo", e);
    return { error: "Não consegui salvar essa imagem. Tente de novo ou use outro arquivo." };
  }
  await db().update(merchants).set({ logoUrl: url }).where(eq(merchants.id, m.id));
  after(async () => {
    await deleteStoredLogo(m.logoUrl);
    await syncMerchant(m.id);
  });
  revalidatePath("/painel", "layout");
  return { ok: true };
}

export async function removeLogo() {
  const m = await requireMerchant();
  await db().update(merchants).set({ logoUrl: null }).where(eq(merchants.id, m.id));
  after(async () => {
    await deleteStoredLogo(m.logoUrl);
    await syncMerchant(m.id);
  });
  revalidatePath("/painel", "layout");
  redirect("/painel/config?logo=removida");
}

const locationSchema = z.object({
  name: z.string().trim().min(1).max(60),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  relevantText: z.string().trim().max(80).optional(),
});

export async function addLocation(formData: FormData) {
  const m = await requireMerchant();
  const parsed = locationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/painel/config?erro=local#unidades");
  const [{ n }] = await db()
    .select({ n: count() })
    .from(locations)
    .where(eq(locations.merchantId, m.id));
  if (n >= 10) redirect("/painel/config?erro=limite#unidades");
  await db()
    .insert(locations)
    .values({ ...parsed.data, relevantText: parsed.data.relevantText || null, merchantId: m.id });
  after(() => syncMerchant(m.id));
  revalidatePath("/painel/config");
  redirect("/painel/config?unidade=adicionada#unidades");
}

export async function deleteLocation(formData: FormData) {
  const m = await requireMerchant();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  await db().delete(locations).where(and(eq(locations.id, id), eq(locations.merchantId, m.id)));
  after(() => syncMerchant(m.id));
  revalidatePath("/painel/config");
  redirect("/painel/config?unidade=removida#unidades");
}
