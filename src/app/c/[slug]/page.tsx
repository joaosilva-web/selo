import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db, customers, merchants } from "@/db";
import { customerCookie } from "@/lib/customer-cookie";
import { BrandHeader, BrandPage, StoreInfo } from "@/components/BrandPage";
import { JoinForm } from "./JoinForm";
import styles from "./cliente.module.css";

async function Join({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [m] = await db().select().from(merchants).where(eq(merchants.slug, slug));
  if (!m) notFound();

  const saved = (await cookies()).get(customerCookie(m.id))?.value;
  const [existing] = saved
    ? await db()
        .select({ id: customers.id, name: customers.name })
        .from(customers)
        .where(and(eq(customers.id, saved), eq(customers.merchantId, m.id)))
    : [];

  return (
    <BrandPage m={m}>
      <BrandHeader m={m} kicker="Cartão fidelidade" />
      <section className={styles.body}>
        {existing ? (
          <div className="card" style={{ display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0 }}>Olá, {existing.name}!</h2>
            <p className="mute" style={{ margin: 0 }}>Você já tem um cartão desta loja neste celular.</p>
            <Link href={`/c/${m.slug}/cartao/${existing.id}`} className="btn acc big block">Abrir meu cartão</Link>
          </div>
        ) : (
          <div className="card">
            <h2>Crie seu cartão</h2>
            <JoinForm slug={m.slug} requirePhone={m.requirePhone} />
          </div>
        )}
        <StoreInfo m={m} />
        <p className="mute small" style={{ textAlign: "center" }}>Cartão digital por Selo</p>
      </section>
    </BrandPage>
  );
}

export default function JoinPage(props: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<p className="wrap mute" style={{ padding: 32 }}>Carregando…</p>}>
      <Join params={props.params} />
    </Suspense>
  );
}
