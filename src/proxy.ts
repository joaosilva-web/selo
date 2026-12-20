import { NextResponse, type NextRequest } from "next/server";
import { verifyToken, SESSION_COOKIE } from "@/lib/token";

// Checagem otimista: a verificação definitiva acontece em requireMerchant().
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const id = token ? await verifyToken(token) : null;
  if (!id) return NextResponse.redirect(new URL("/entrar", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/painel/:path*"],
};
