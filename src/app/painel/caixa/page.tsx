import { Suspense } from "react";
import { requireMerchant } from "@/lib/session";
import { Scanner } from "./Scanner";

export const metadata = { title: "Caixa" };

async function Caixa() {
  const m = await requireMerchant();
  return (
    <>
      <div>
        <h1 style={{ marginBottom: 6 }}>Caixa</h1>
        <p className="mute" style={{ margin: 0 }}>
          Aponte a câmera para o QR do cartão do cliente. A cada {m.stampsRequired} selos ele ganha: {m.rewardText}.
        </p>
      </div>
      <Scanner />
    </>
  );
}

export default function CaixaPage() {
  return (
    <Suspense fallback={<p className="mute">Carregando…</p>}>
      <Caixa />
    </Suspense>
  );
}
