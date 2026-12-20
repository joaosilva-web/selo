"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db, merchants } from "@/db";
import { createSession, deleteSession } from "@/lib/session";

export type FormState = { error?: string } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do estabelecimento"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres"),
});

function slugify(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "loja"
  );
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const [taken] = await db().select({ id: merchants.id }).from(merchants).where(eq(merchants.email, email));
  if (taken) return { error: "Já existe uma conta com este e-mail" };

  let slug = slugify(name);
  const [slugTaken] = await db().select({ id: merchants.id }).from(merchants).where(eq(merchants.slug, slug));
  if (slugTaken) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const [m] = await db()
    .insert(merchants)
    .values({ name, email, slug, passwordHash: await bcrypt.hash(password, 10) })
    .returning({ id: merchants.id });

  await createSession(m.id);
  redirect("/painel/config?novo=1");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const [m] = await db().select().from(merchants).where(eq(merchants.email, parsed.data.email));
  if (!m || !(await bcrypt.compare(parsed.data.password, m.passwordHash))) {
    return { error: "E-mail ou senha incorretos" };
  }
  await createSession(m.id);
  redirect("/painel");
}

export async function logout() {
  await deleteSession();
  redirect("/entrar");
}
