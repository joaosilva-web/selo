import { Suspense } from "react";
import QRCode from "qrcode";
import { requireMerchant } from "@/lib/session";
import { appUrl } from "@/lib/env";
import { textOn } from "@/lib/brand";
import { PrintButton } from "./PrintButton";
import styles from "./qr.module.css";

export const metadata = { title: "Cartaz do QR code" };

async function Poster() {
  const m = await requireMerchant();
  const url = `${appUrl()}/c/${m.slug}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, width: 600 });
  return (
    <>
      <div className={`row ${styles.noPrint}`} style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>Cartaz para o balcão</h1>
        <PrintButton />
      </div>
      <div className={styles.poster} style={{ background: m.color, color: textOn(m.color, m.textColor) }}>
        {m.logoUrl && <img src={m.logoUrl} alt="" className={styles.logo} />}
        <p className={styles.kicker}>Cartão fidelidade</p>
        <h2 className={styles.title}>{m.name}</h2>
        <div className={styles.qr} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className={styles.lead}>
          Aponte a câmera, salve o cartão na carteira do celular e ganhe {m.rewardText.toLowerCase()} a cada{" "}
          {m.stampsRequired} visitas.
        </p>
        <p className={styles.url}>{url.replace(/^https?:\/\//, "")}</p>
      </div>
    </>
  );
}

export default function QrPage() {
  return (
    <Suspense fallback={<p className="mute">Carregando…</p>}>
      <Poster />
    </Suspense>
  );
}
