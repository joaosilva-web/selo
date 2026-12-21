"use client";

import { useActionState, useEffect, useState } from "react";
import { BrandHeader, BrandPage, StoreInfo, type BrandData } from "@/components/BrandPage";
import { removeCover, removeLogo, savePage, uploadCover, uploadLogo, type LogoState } from "@/app/actions/painel";
import { defaultDescription } from "@/lib/brand";
import { ImageForm } from "./ImageForm";
import styles from "./config.module.css";

type Fields = Pick<
  BrandData,
  "pageTitle" | "pageDescription" | "rules" | "instagram" | "whatsapp" | "address" | "textColor" | "logoStyle"
> & { requirePhone: boolean };

const textModes = [
  ["auto", "Automática"],
  ["light", "Clara"],
  ["dark", "Escura"],
] as const;

const logoStyles = [
  ["circle", "Círculo branco", "Para logos com fundo ou cores escuras"],
  ["plain", "Sem fundo", "Para PNG transparente que contrasta com a cor da loja"],
  ["large", "Grande", "Para logotipos horizontais, sem moldura"],
] as const;

export function PageEditor({ brand, requirePhone, enabled }: { brand: BrandData; requirePhone: boolean; enabled: boolean }) {
  const [f, setF] = useState<Fields>({
    pageTitle: brand.pageTitle,
    pageDescription: brand.pageDescription,
    rules: brand.rules,
    instagram: brand.instagram,
    whatsapp: brand.whatsapp,
    address: brand.address,
    textColor: brand.textColor,
    logoStyle: brand.logoStyle,
    requirePhone,
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [state, action, pending] = useActionState<LogoState, FormData>(savePage, undefined);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (state?.ok) setDirty(false);
  }, [state]);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setDirty(true);
  };
  const text = (v: string) => (v.trim() ? v : null);

  const live: BrandData = {
    ...brand,
    ...f,
    instagram: f.instagram ? f.instagram.replace(/^@/, "") : null,
    logoUrl: logoPreview ?? brand.logoUrl,
    coverUrl: coverPreview ?? brand.coverUrl,
  };

  return (
    <section id="pagina" className={`card ${styles.editor}`}>
      <div className={styles.editorMain}>
        <div>
          <h3>Página do cliente</h3>
          <p className="mute small" style={{ margin: 0 }}>
            É a página que abre quando o cliente escaneia o QR. A prévia ao lado atualiza enquanto você edita.
          </p>
        </div>

        <fieldset className={styles.group}>
          <legend>Imagens</legend>
          <ImageForm
            field="cover"
            label="Capa (opcional)"
            hint="Foto da loja ou do produto. Fica no topo, com a cor da loja por cima para o texto continuar legível."
            current={brand.coverUrl}
            enabled={enabled}
            action={uploadCover}
            removeAction={removeCover}
            onPreview={setCoverPreview}
          />
          <ImageForm
            field="logo"
            label="Logo"
            hint="Quadrada, com a marca centralizada. Também vai para o cartão do Google Wallet e da Apple Wallet."
            current={brand.logoUrl}
            enabled={enabled}
            action={uploadLogo}
            removeAction={removeLogo}
            onPreview={setLogoPreview}
          />
        </fieldset>

        <form action={action} className="stack">
          <fieldset className={styles.group}>
            <legend>Aparência</legend>
            <div className={styles.choice} role="radiogroup" aria-label="Estilo da logo">
              {logoStyles.map(([v, label, hint]) => (
                <label key={v} className={f.logoStyle === v ? styles.on : ""}>
                  <input type="radio" name="logoStyle" value={v} checked={f.logoStyle === v} onChange={() => set("logoStyle", v)} />
                  <b>{label}</b>
                  <span>{hint}</span>
                </label>
              ))}
            </div>
            <label>
              Cor do texto sobre a cor da loja
              <select
                name="textColor"
                id="textColor"
                value={f.textColor}
                onChange={(e) => set("textColor", e.target.value as Fields["textColor"])}
              >
                {textModes.map(([v, label]) => (
                  <option key={v} value={v}>{label}{v === "auto" ? " (recomendado)" : ""}</option>
                ))}
              </select>
            </label>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Textos</legend>
            <label>
              Título
              <input
                name="pageTitle"
                id="pageTitle"
                maxLength={60}
                placeholder={brand.name}
                value={f.pageTitle ?? ""}
                onChange={(e) => set("pageTitle", text(e.target.value))}
              />
            </label>
            <label>
              Descrição
              <textarea
                name="pageDescription"
                id="pageDescription"
                rows={3}
                maxLength={280}
                placeholder={defaultDescription(brand.rewardText, brand.stampsRequired)}
                value={f.pageDescription ?? ""}
                onChange={(e) => set("pageDescription", text(e.target.value))}
              />
            </label>
            <label>
              Regras do programa
              <textarea
                name="rules"
                id="rules"
                rows={4}
                maxLength={1000}
                placeholder={"Ex.: 1 selo por compra acima de R$ 15.\nSelos valem por 6 meses.\nPrêmio não é cumulativo com outras promoções."}
                value={f.rules ?? ""}
                onChange={(e) => set("rules", text(e.target.value))}
              />
            </label>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Contato</legend>
            <div className="grid cols-2">
              <label>
                Instagram
                <input
                  name="instagram"
                  id="instagram"
                  placeholder="@sualoja"
                  autoComplete="off"
                  value={f.instagram ? `@${f.instagram.replace(/^@/, "")}` : ""}
                  onChange={(e) => set("instagram", text(e.target.value.replace(/^@/, "")))}
                />
              </label>
              <label>
                WhatsApp
                <input
                  name="whatsapp"
                  id="whatsapp"
                  type="tel"
                  inputMode="tel"
                  placeholder="(44) 90000-0000"
                  value={f.whatsapp ?? ""}
                  onChange={(e) => set("whatsapp", text(e.target.value))}
                />
              </label>
            </div>
            <label>
              Endereço
              <input
                name="address"
                id="address"
                maxLength={160}
                placeholder="Rua, número, bairro, cidade"
                value={f.address ?? ""}
                onChange={(e) => set("address", text(e.target.value))}
              />
            </label>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Cadastro do cliente</legend>
            <label className="check">
              <input
                type="checkbox"
                name="requirePhone"
                id="requirePhone"
                checked={f.requirePhone}
                onChange={(e) => set("requirePhone", e.target.checked)}
              />
              <span>Celular obrigatório no cadastro</span>
            </label>
          </fieldset>

          {state?.error && <p className="alert err" role="alert">{state.error}</p>}
          {state?.ok && !dirty && <p className="alert ok">Página atualizada.</p>}
          <div className={styles.saveBar}>
            <button className="btn acc" disabled={pending || !dirty}>
              {pending ? "Salvando…" : "Salvar página"}
            </button>
            {dirty && <span className="mute small">Alterações não salvas</span>}
          </div>
        </form>
      </div>

      <aside className={styles.previewCol} aria-label="Prévia da página do cliente">
        <p className="mute small" style={{ margin: "0 0 10px" }}>Prévia</p>
        <div className={styles.phone}>
          <div className={styles.phoneScreen}>
            <BrandPage m={live} preview>
              <BrandHeader m={live} kicker="Cartão fidelidade" />
              <div className={styles.previewBody}>
                <div className="card" style={{ display: "grid", gap: 10 }}>
                  <h2 style={{ margin: 0, fontSize: 22 }}>Crie seu cartão</h2>
                  <div className={styles.fakeInput}>Seu nome</div>
                  <div className={styles.fakeInput}>{f.requirePhone ? "Celular" : "Celular (opcional)"}</div>
                  <span className="btn acc block" aria-hidden="true">Criar meu cartão</span>
                </div>
                <StoreInfo m={live} />
              </div>
            </BrandPage>
          </div>
        </div>
      </aside>
    </section>
  );
}
