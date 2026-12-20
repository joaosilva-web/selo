import { Suspense } from "react";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, customers } from "@/db";
import { requireMerchant } from "@/lib/session";
import { shortCode } from "@/lib/google-wallet";

export const metadata = { title: "Clientes" };

const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" });

async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const m = await requireMerchant();
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const term = `%${q.replace(/[%_]/g, "")}%`;
  const rows = await db()
    .select()
    .from(customers)
    .where(
      and(
        eq(customers.merchantId, m.id),
        q ? or(ilike(customers.name, term), ilike(customers.phone, term)) : undefined,
      ),
    )
    .orderBy(desc(customers.updatedAt))
    .limit(200);

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>Clientes</h1>
        <form className="row" role="search">
          <input name="q" id="q" defaultValue={q} placeholder="Buscar por nome ou telefone" style={{ width: 260 }} />
          <button className="btn">Buscar</button>
        </form>
      </div>
      <div className="card scroll">
        {rows.length === 0 ? (
          <p className="mute" style={{ margin: 0 }}>
            {q ? "Nenhum cliente encontrado." : "Ainda não há clientes. Coloque o QR code no balcão."}
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>Código</th>
                <th>Selos</th>
                <th>Prêmios</th>
                <th>Desde</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.phone ?? "—"}</td>
                  <td className="mono">{shortCode(c.id)}</td>
                  <td>{c.stamps}/{m.stampsRequired}</td>
                  <td>{c.rewardsRedeemed}</td>
                  <td>{fmt.format(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {rows.length === 200 && <p className="mute small">Mostrando os 200 mais recentes. Use a busca para achar outros.</p>}
    </>
  );
}

export default function ClientesPage(props: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<p className="mute">Carregando…</p>}>
      <Clientes searchParams={props.searchParams} />
    </Suspense>
  );
}
