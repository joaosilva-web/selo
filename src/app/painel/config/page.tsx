import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, locations } from "@/db";
import { requireMerchant } from "@/lib/session";
import { appleEnabled, googleEnabled } from "@/lib/env";
import { addLocation, deleteLocation, saveSettings } from "@/app/actions/painel";
import { LocateButton } from "./LocateButton";
import { PageEditor } from "./PageEditor";
import { toBrand } from "@/components/BrandPage";
import { blobEnabled } from "@/lib/logo";

export const metadata = { title: "Configurações" };

type SP = Promise<{ novo?: string; salvo?: string; erro?: string; unidade?: string; logo?: string; capa?: string }>;

const errors: Record<string, string> = {
  dados: "Confira os campos: a meta de selos fica entre 2 e 50.",
  local: "Confira o nome e as coordenadas da unidade.",
  limite: "As carteiras aceitam no máximo 10 unidades por cartão.",
};

async function Config({ searchParams }: { searchParams: SP }) {
  const m = await requireMerchant();
  const sp = await searchParams;
  const locs = await db().select().from(locations).where(eq(locations.merchantId, m.id)).orderBy(asc(locations.createdAt));

  return (
    <>
      <h1 style={{ margin: 0 }}>Configurações</h1>
      {sp.novo && (
        <p className="alert ok">
          Conta criada. Ajuste o programa abaixo, cadastre a unidade da loja e depois imprima o QR code.
        </p>
      )}
      {sp.salvo && <p className="alert ok">Alterações salvas.</p>}
      {sp.logo && <p className="alert ok">Logo removida.</p>}
      {sp.capa && <p className="alert ok">Capa removida.</p>}
      {sp.unidade && <p className="alert ok">Unidade {sp.unidade === "removida" ? "removida" : "adicionada"}.</p>}
      {sp.erro && <p className="alert err">{errors[sp.erro] ?? "Algo deu errado."}</p>}

      <div className="grid cols-2">
        <form action={saveSettings} className="card stack">
          <h3>Programa de fidelidade</h3>
          <label>
            Nome que aparece no cartão
            <input name="name" id="name" defaultValue={m.name} required maxLength={60} />
          </label>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label>
              Cor
              <input type="color" name="color" id="color" defaultValue={m.color} />
            </label>
            <label style={{ flex: 1 }}>
              Selos para ganhar o prêmio
              <input type="number" name="stampsRequired" id="stampsRequired" min={2} max={50} defaultValue={m.stampsRequired} required />
            </label>
          </div>
          <label>
            Prêmio
            <input name="rewardText" id="rewardText" defaultValue={m.rewardText} required maxLength={80} placeholder="Um café grátis" />
          </label>
          <button className="btn acc">Salvar</button>
        </form>

        <div className="card">
          <h3>Carteiras</h3>
          <ul style={{ paddingLeft: 18, margin: "0 0 12px" }}>
            <li>Google Wallet: {googleEnabled() ? <b>ativo</b> : "não configurado"}</li>
            <li>Apple Wallet: {appleEnabled() ? <b>ativo</b> : "não configurado"}</li>
          </ul>
          <p className="mute small">
            As credenciais são do SaaS, configuradas nas variáveis de ambiente. Cada loja ganha a própria classe
            de cartão no Google e usa o mesmo Pass Type ID na Apple.
          </p>
          <h3 style={{ marginTop: 20 }}>Link do cliente</h3>
          <p className="mute small">
            <code>/c/{m.slug}</code> · <a href={`/c/${m.slug}`} target="_blank" rel="noreferrer">abrir</a> ·{" "}
            <Link href="/painel/qr">imprimir cartaz com QR</Link>
          </p>
        </div>
      </div>

      <PageEditor brand={toBrand(m)} requirePhone={m.requirePhone} enabled={blobEnabled()} />

      <section id="unidades" className="card">
        <h3>Unidades e aviso de proximidade</h3>
        <p className="mute small">
          Cada unidade vira uma coordenada no cartão. O celular mostra o cartão quando o cliente passa perto. Na Apple
          aparece o texto abaixo; no Google o texto é do próprio Google. Máximo de 10.
        </p>
        {locs.length > 0 && (
          <div className="scroll" style={{ marginBottom: 16 }}>
            <table>
              <thead>
                <tr><th>Unidade</th><th>Coordenadas</th><th>Texto (Apple)</th><th></th></tr>
              </thead>
              <tbody>
                {locs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.name}</td>
                    <td className="mono small">{l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}</td>
                    <td>{l.relevantText ?? "—"}</td>
                    <td>
                      <form action={deleteLocation}>
                        <input type="hidden" name="id" value={l.id} />
                        <button className="btn ghost">Remover</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {locs.length < 10 && (
          <form action={addLocation} className="stack">
            <div className="grid cols-3">
              <label>
                Nome da unidade
                <input name="name" id="loc-name" required maxLength={60} placeholder="Centro" />
              </label>
              <label>
                Latitude
                <input name="latitude" id="loc-lat" required inputMode="decimal" placeholder="-23.4205" />
              </label>
              <label>
                Longitude
                <input name="longitude" id="loc-lng" required inputMode="decimal" placeholder="-51.9331" />
              </label>
            </div>
            <label>
              Texto na tela de bloqueio (Apple, opcional)
              <input name="relevantText" id="loc-text" maxLength={80} placeholder={`Você está perto da ${m.name}!`} />
            </label>
            <div className="row">
              <button className="btn acc">Adicionar unidade</button>
              <LocateButton latId="loc-lat" lngId="loc-lng" />
            </div>
            <p className="mute small" style={{ margin: 0 }}>
              Dica: no Google Maps, toque e segure no ponto da loja e copie os números que aparecem.
            </p>
          </form>
        )}
      </section>
    </>
  );
}

export default function ConfigPage(props: { searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mute">Carregando…</p>}>
      <Config searchParams={props.searchParams} />
    </Suspense>
  );
}
