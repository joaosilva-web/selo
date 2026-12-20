import Link from "next/link";
import styles from "./home.module.css";

const steps = [
  ["Cliente escaneia o QR do balcão", "Digita o nome e salva o cartão no Google Wallet ou na Apple Wallet. Sem baixar app."],
  ["Caixa soma um selo", "O atendente aponta a câmera do celular para o cartão e toca em “+1 selo”. O saldo atualiza na carteira na hora."],
  ["Perto da loja, o cartão aparece", "O celular mostra o cartão na tela de bloqueio quando o cliente passa por uma das suas unidades."],
];

export default function Home() {
  return (
    <main>
      <header className={styles.top}>
        <div className="wrap row" style={{ justifyContent: "space-between" }}>
          <Link href="/" className={styles.brand}>
            <span className={styles.dot} /> Selo
          </Link>
          <nav className="row">
            <Link href="/entrar" className="btn ghost">Entrar</Link>
            <Link href="/cadastro" className="btn acc">Criar conta</Link>
          </nav>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={`wrap ${styles.heroGrid}`}>
          <div>
            <h1>O cartão fidelidade que mora na carteira do celular do seu cliente</h1>
            <p className={styles.lead}>
              Troque o cartãozinho de papel por um passe no Google Wallet e na Apple Wallet. O cliente salva
              com um QR code, junta selos no caixa e é lembrado quando passa perto da loja.
            </p>
            <div className="row">
              <Link href="/cadastro" className="btn acc big">Começar agora</Link>
              <Link href="/entrar" className="btn ghost big">Já tenho conta</Link>
            </div>
          </div>
          <div className={styles.phone} aria-hidden="true">
            <div className={styles.pass}>
              <div className={styles.passTop}>
                <b>Café Grão</b>
                <span>Selos 7/10</span>
              </div>
              <div className="stamps" style={{ color: "#fff" }}>
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className={`stamp ${i < 7 ? "on" : ""}`} />
                ))}
              </div>
              <div className={styles.qr} />
            </div>
            <div className={styles.toast}>
              <b>Café Grão</b>
              <span>Você está perto! Faltam 3 selos para o café grátis</span>
            </div>
          </div>
        </div>
        <p className="wrap mute small">Café Grão é uma loja de exemplo.</p>
      </section>

      <section className={styles.how}>
        <div className="wrap">
          <h2>Funciona em três passos</h2>
          <div className="grid cols-3">
            {steps.map(([t, d]) => (
              <div key={t} className="card">
                <h3>{t}</h3>
                <p className="mute" style={{ margin: 0 }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className={`wrap ${styles.foot}`}>
        <span className="mute small">Selo · cartão fidelidade digital</span>
      </footer>
    </main>
  );
}
