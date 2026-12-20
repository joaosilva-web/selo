import { SignJWT, jwtVerify } from "jose";

// Sem "server-only" para poder ser usado também no proxy.ts.
export const SESSION_COOKIE = "selo_session";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET precisa ter 32+ caracteres");
  return new TextEncoder().encode(s);
}

export async function signToken(merchantId: string, maxAgeSeconds: number) {
  return new SignJWT({ sub: merchantId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(secret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
