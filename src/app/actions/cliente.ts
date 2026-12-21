"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, customers, merchants } from "@/db";
import { customerCookie } from "@/lib/customer-cookie";

export type JoinState = { error?: string } | undefined;

const schema = z.object({
  slug: z.string().min(1),
  name: z.string().trim().min(2, "Informe seu nome").max(60),
  phone: z.string().trim().max(20).optional(),
  consent: z.literal("on", { message: "Aceite os termos para continuar" }),
});

export async function joinProgram(_: JoinState, formData: FormData): Promise<JoinState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { slug, name, phone } = parsed.data;

  const [m] = await db().select().from(merchants).where(eq(merchants.slug, slug));
  if (!m) return { error: "Loja não encontrada" };

  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits && (digits.length < 10 || digits.length > 13)) return { error: "Confira o número do celular, com DDD" };
  if (m.requirePhone && !digits) return { error: "Informe seu celular com DDD" };

  const [c] = await db()
    .insert(customers)
    .values({
      merchantId: m.id,
      name,
      phone: digits || null,
      authToken: randomBytes(24).toString("hex"),
    })
    .returning({ id: customers.id });

  // Lembra o cartão neste aparelho para quem escanear o QR de novo.
  (await cookies()).set(customerCookie(m.id), c.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });

  redirect(`/c/${m.slug}/cartao/${c.id}`);
}
