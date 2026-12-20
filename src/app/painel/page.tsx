import { Suspense } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db, customers, events } from "@/db";
import { requireMerchant } from "@/lib/session";
import { appUrl, appleEnabled, googleEnabled } from "@/lib/env";
import styles from "./painel.module.css";

export const metadata = { title: "Visão geral" };

const startOfToday = sql`(date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')`;
const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

async function Dashboard() {
  const m = await requireMerchant();
  const d = db();
  const [[total], [today], [redeems], [near], recent] = await Promise.all([
    d.select({ n: count() }).from(customers).where(eq(customers.merchantId, m.id)),
    d.select({ n: count() }).from(events).where(and(eq(events.merchantId, m.id), eq(events.type, "stamp"), gte(events.createdAt, startOfToday))),
    d.select({ n: count() }).from(events).where(and(eq(events.merchantId, m.id), eq(events.type, "redeem"), gte(events.createdAt, sql`now() - interval '30 days'`))),
    d.select({ n: count() }).from(customers).where(and(eq(customers.merchantId, m.id), gte(customers.stamps, Math.max(1, m.stampsRequired - 2)))),
    d.select({ type: events.type, at: events.createdAt, name: customers.name })
      .from(events)
      .innerJoin(customers, eq(events.customerId, customers.id))
      .where(eq(events.merchantId, m.id))
      .orderBy(desc(events.createdAt))
      .limit(10),
  ]);

  const joinUrl = `${appUrl()}/c/${m.slug}`;
  const svg = await QRCode.toString(joinUrl, { type: "svg", margin: 1, width: 320 });
  const walletsOff = !googleEnabled() && !appleEnabled();

  const stats = [
    [total.n, "clientes com cartão"],
    [today.n, "selos dados hoje"],
    [redeems.n, "prêmios nos últimos 30 dias"],
    [near.n, "clientes perto do prêmio"],
  ];

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>{m.name}</h1>
        <Link href="/painel/caixa" className="btn acc big">Abrir o caixa</Link>
      </div>

      {walletsOff && (
        <p className="alert err">
          Nenhuma carteira está configurada ainda. Os cartões funcionam no navegador, mas o botão de salvar na
          carteira só aparece depois de preencher as variáveis do Google Wallet ou da Apple Wallet.
        </p>
      )}

      <div className="grid cols-4">
        {stats.map(([n, label]) => (
          <div key={String(label)} className="card stat">
            <b>{n}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>QR code do balcão</h3>
          <p className="mute small">Leva o cliente para <code>{joinUrl.replace(/^https?:\/\//, "")}</code>, onde ele cria o cartão.</p>
          <div className={styles.qr} style={{ maxWidth: 240 }} dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="row" style={{ marginTop: 14 }}>
            <Link href="/painel/qr" className="btn">Imprimir cartaz</Link>
            <a href={joinUrl} className="btn ghost" target="_blank" rel="noreferrer">Ver como o cliente</a>
          </div>
        </div>
        <div className="card">
          <h3>Últimos movimentos</h3>
          {recent.length === 0 ? (
            <p className="mute">Nenhum selo ainda. Escaneie um cartão no caixa para começar.</p>
          ) : (
            <table>
              <tbody>
                {recent.map((e, i) => (
                  <tr key={i}>
                    <td>{e.name}</td>
                    <td>{e.type === "stamp" ? "+1 selo" : "Prêmio resgatado"}</td>
                    <td className="mute small">{fmt.format(e.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}

export default function PainelPage() {
  return (
    <Suspense fallback={<p className="mute">Carregando…</p>}>
      <Dashboard />
    </Suspense>
  );
}
