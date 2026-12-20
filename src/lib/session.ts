import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, merchants, type Merchant } from "@/db";
import { verifyToken, signToken, SESSION_COOKIE } from "./token";

const MAX_AGE = 60 * 60 * 24 * 30;

export async function createSession(merchantId: string) {
  const token = await signToken(merchantId, MAX_AGE);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getMerchantId() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

// Camada de acesso: toda página/ação do painel passa por aqui.
export async function requireMerchant(): Promise<Merchant> {
  const id = await getMerchantId();
  if (!id) redirect("/entrar");
  const [m] = await db().select().from(merchants).where(eq(merchants.id, id));
  if (!m) redirect("/entrar");
  return m;
}
