import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { and, eq } from "drizzle-orm";
import { db, customers, merchants } from "@/db";
import { appleEnabled, googleEnabled } from "@/lib/env";
import { shortCode } from "@/lib/google-wallet";
import styles from "../../cliente.module.css";

const UUID = /^[0-9a-f-]{36}$/i;

async function Card({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!UUID.test(id)) notFound();
  const [row] = await db()
    .select({ c: customers, m: merchants })
    .from(customers)
    .innerJoin(merchants, eq(customers.merchantId, merchants.id))
    .where(and(eq(customers.id, id), eq(merchants.slug, slug)));
  if (!row) notFound();
  const { c, m } = row;

  const ua = (await headers()).get("user-agent") ?? "";
  const ios = /iPhone|iPad|iPod/i.test(ua);
  const svg = await QRCode.toString(c.id, { type: "svg", margin: 0, width: 200 });

  const google = googleEnabled() && (
    <a key="g" href={`/api/google/save/${c.id}`} className="btn big block">Adicionar ao Google Wallet</a>
  );
  const apple = appleEnabled() && (
    <a key="a" href={`/api/apple/pass/${c.id}`} className="btn big block">Adicionar à Apple Wallet</a>
  );
  const buttons = ios ? [apple, google] : [google, apple];

  return (
    <main className={styles.page} style={{ "--brand": m.color } as React.CSSProperties}>
      <header className={styles.head}>
        {m.logoUrl && <img src={m.logoUrl} alt="" className={styles.logo} />}
        <p className={styles.kicker}>Seu cartão fidelidade</p>
        <h1 className={styles.title}>{m.name}</h1>
      </header>
      <section className={styles.body}>
        <div className={styles.pass}>
          <div className={styles.passTop}>
            <b>{c.name}</b>
            <span>Selos {c.stamps}/{m.stampsRequired}</span>
          </div>
          <div className="stamps" style={{ color: "#fff" }}>
            {Array.from({ length: m.stampsRequired }, (_, i) => (
              <span key={i} className={`stamp ${i < c.stamps ? "on" : ""}`} />
            ))}
          </div>
          <div className={styles.qr} dangerouslySetInnerHTML={{ __html: svg }} />
          <p className={styles.code}>{shortCode(c.id)}</p>
        </div>

        <div className={`card ${styles.wallet}`}>
          {googleEnabled() || appleEnabled() ? (
            <>
              <p style={{ margin: 0 }}>Salve na carteira do celular para receber os selos e um lembrete quando passar perto da loja.</p>
              {buttons}
            </>
          ) : (
            <p className="mute" style={{ margin: 0 }}>Mostre este QR no caixa. Guarde o link desta página para voltar ao cartão.</p>
          )}
        </div>
        <p className="mute small" style={{ textAlign: "center" }}>
          A cada {m.stampsRequired} selos: {m.rewardText}
        </p>
      </section>
    </main>
  );
}

export default function CardPage(props: { params: Promise<{ slug: string; id: string }> }) {
  return (
    <Suspense fallback={<p className="wrap mute" style={{ padding: 32 }}>Carregando…</p>}>
      <Card params={props.params} />
    </Suspense>
  );
}
