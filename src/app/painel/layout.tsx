import { Suspense } from "react";
import Link from "next/link";
import { requireMerchant } from "@/lib/session";
import { logout } from "@/app/actions/auth";
import styles from "./painel.module.css";

const nav = [
  ["/painel", "Visão geral"],
  ["/painel/caixa", "Caixa"],
  ["/painel/clientes", "Clientes"],
  ["/painel/config", "Configurações"],
];

async function MerchantName() {
  const m = await requireMerchant();
  return <span className={styles.name}>{m.name}</span>;
}

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.bar}>
        <div className={`wrap ${styles.barIn}`}>
          <Link href="/painel" className={styles.brand}>
            <span className={styles.dot} />
            <Suspense fallback={<span className={styles.name}>Selo</span>}>
              <MerchantName />
            </Suspense>
          </Link>
          <nav className={styles.nav}>
            {nav.map(([href, label]) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
            <form action={logout}>
              <button className={styles.out}>Sair</button>
            </form>
          </nav>
        </div>
      </header>
      <main className={`wrap ${styles.main}`}>{children}</main>
    </div>
  );
}
