import "server-only";
import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, customers, type Customer } from "@/db";

const UUID = /^[0-9a-f-]{36}$/i;

// O iPhone envia "Authorization: ApplePass <authenticationToken>" em toda chamada.
export async function authorizePass(
  req: Request,
  passTypeId: string,
  serial: string,
): Promise<Customer | null> {
  if (passTypeId !== process.env.APPLE_PASS_TYPE_ID || !UUID.test(serial)) return null;
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("ApplePass ") ? header.slice(10) : "";
  if (!token) return null;
  const [c] = await db().select().from(customers).where(eq(customers.id, serial));
  if (!c) return null;
  const a = Buffer.from(token);
  const b = Buffer.from(c.authToken);
  return a.length === b.length && timingSafeEqual(a, b) ? c : null;
}
