"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { removeLogo, uploadLogo, type LogoState } from "@/app/actions/painel";
import styles from "./config.module.css";

export function LogoForm({ current, color, enabled }: { current: string | null; color: string; enabled: boolean }) {
  const [state, action, pending] = useActionState<LogoState, FormData>(uploadLogo, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  // Depois de salvar, limpa a prévia local e mostra a logo salva.
  useEffect(() => {
    setError(state?.error ?? null);
    if (state?.ok) {
      form.current?.reset();
      setPreview(null);
    }
  }, [state]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const shown = preview ?? current;

  return (
    <div className="card">
      <h3>Logo</h3>
      <div className={styles.logoRow}>
        <div className={styles.logoBox} style={{ background: color }}>
          {shown ? <img src={shown} alt="Logo da loja" /> : <span>Sem logo</span>}
        </div>
        <div className={styles.logoSide}>
          {enabled ? (
            <form ref={form} action={action} className="stack">
              <label>
                Enviar imagem (PNG, JPG ou WebP, até 3 MB)
                <input
                  type="file"
                  name="logo"
                  id="logo"
                  accept="image/png,image/jpeg,image/webp"
                  required
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setError(null);
                    setPreview(f ? URL.createObjectURL(f) : null);
                  }}
                />
              </label>
              {error && <p className="alert err" role="alert">{error}</p>}
              {state?.ok && !preview && <p className="alert ok">Logo atualizada.</p>}
              <div className="row">
                <button className="btn acc" disabled={pending || !preview}>
                  {pending ? "Enviando…" : "Salvar logo"}
                </button>
                {current && !preview && (
                  <button type="submit" formAction={removeLogo} formNoValidate className="btn ghost" disabled={pending}>
                    Remover
                  </button>
                )}
              </div>
            </form>
          ) : (
            <p className="alert err">O armazenamento de imagens (Vercel Blob) ainda não está ligado a este projeto.</p>
          )}
          <p className="mute small" style={{ margin: 0 }}>
            Use uma imagem quadrada com a marca centralizada. Ela é ajustada sozinha para o cartão do Google
            Wallet (um círculo) e para os ícones da Apple Wallet.
          </p>
        </div>
      </div>
    </div>
  );
}
