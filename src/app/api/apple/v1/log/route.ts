// O iPhone envia aqui os erros do web service. Útil para depurar na Vercel.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  console.warn("Apple Wallet log", JSON.stringify(body));
  return new Response(null, { status: 200 });
}
