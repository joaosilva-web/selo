// Cabeçalho e rodapé da página do cliente. Sem dependências de servidor,
// para servir também à prévia ao vivo no painel.
import type { CSSProperties, ReactNode } from "react";
import {
  defaultDescription,
  formatPhone,
  instagramUrl,
  mapsUrl,
  textOn,
  whatsappUrl,
  type LogoStyle,
  type TextMode,
} from "@/lib/brand";
import styles from "./brand-page.module.css";

export type BrandData = {
  name: string;
  color: string;
  logoUrl: string | null;
  coverUrl: string | null;
  pageTitle: string | null;
  pageDescription: string | null;
  rules: string | null;
  instagram: string | null;
  whatsapp: string | null;
  address: string | null;
  textColor: TextMode;
  logoStyle: LogoStyle;
  rewardText: string;
  stampsRequired: number;
};

// Só os campos públicos da marca. Use sempre que os dados forem para um componente
// do cliente, para nunca serializar e-mail ou hash de senha do lojista.
export function toBrand(m: BrandData): BrandData {
  return {
    name: m.name,
    color: m.color,
    logoUrl: m.logoUrl,
    coverUrl: m.coverUrl,
    pageTitle: m.pageTitle,
    pageDescription: m.pageDescription,
    rules: m.rules,
    instagram: m.instagram,
    whatsapp: m.whatsapp,
    address: m.address,
    textColor: m.textColor,
    logoStyle: m.logoStyle,
    rewardText: m.rewardText,
    stampsRequired: m.stampsRequired,
  };
}

export function brandVars(m: Pick<BrandData, "color" | "textColor">): CSSProperties {
  return {
    "--brand": m.color,
    "--on-brand": textOn(m.color, m.textColor),
    "--btn-ink": textOn(m.color, "auto"),
  } as CSSProperties;
}

export function BrandPage({ m, children, preview }: { m: BrandData; children: ReactNode; preview?: boolean }) {
  if (preview) {
    return (
      <div className={`${styles.page} ${styles.preview}`} style={brandVars(m)}>
        {children}
      </div>
    );
  }
  return (
    <main className={styles.page} style={brandVars(m)}>
      {children}
    </main>
  );
}

export function BrandHeader({ m, kicker, compact }: { m: BrandData; kicker: string; compact?: boolean }) {
  const title = m.pageTitle || m.name;
  const description = compact ? null : m.pageDescription || defaultDescription(m.rewardText, m.stampsRequired);
  return (
    <header className={`${styles.head} ${m.coverUrl ? styles.withCover : ""} ${compact ? styles.compact : ""}`}>
      {m.coverUrl && <img src={m.coverUrl} alt="" className={styles.cover} />}
      <div className={styles.headIn}>
        {m.logoUrl && <img src={m.logoUrl} alt={m.name} className={`${styles.logo} ${styles[m.logoStyle]}`} />}
        <p className={styles.kicker}>{kicker}</p>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.lead}>{description}</p>}
      </div>
    </header>
  );
}

export function StoreInfo({ m }: { m: BrandData }) {
  const ig = instagramUrl(m.instagram);
  const wa = whatsappUrl(m.whatsapp);
  const map = mapsUrl(m.address);
  const hasContact = ig || wa || map;
  return (
    <>
      {m.rules && (
        <section className={`card ${styles.rules}`}>
          <h3>Regras do programa</h3>
          <p>{m.rules}</p>
        </section>
      )}
      {hasContact && (
        <nav className={styles.contact} aria-label="Contato da loja">
          {ig && (
            <a href={ig} target="_blank" rel="noreferrer">
              <span>Instagram</span>
              <b>@{m.instagram}</b>
            </a>
          )}
          {wa && m.whatsapp && (
            <a href={wa} target="_blank" rel="noreferrer">
              <span>WhatsApp</span>
              <b>{formatPhone(m.whatsapp)}</b>
            </a>
          )}
          {map && (
            <a href={map} target="_blank" rel="noreferrer">
              <span>Endereço</span>
              <b>{m.address}</b>
            </a>
          )}
        </nav>
      )}
    </>
  );
}
