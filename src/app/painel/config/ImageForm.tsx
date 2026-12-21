"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { LogoState } from "@/app/actions/painel";
import styles from "./config.module.css";

type Props = {
  field: "logo" | "cover";
  label: string;
  hint: string;
  current: string | null;
  enabled: boolean;
  action: (state: LogoState, formData: FormData) => Promise<LogoState>;
  removeAction: () => Promise<void>;
  onPreview?: (url: string | null) => void;
};

export function ImageForm({ field, label, hint, current, enabled, action, removeAction, onPreview }: Props) {
  const [state, submit, pending] = useActionState<LogoState, FormData>(action, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setError(state?.error ?? null);
    if (state?.ok) {
      form.current?.reset();
      setPreview(null);
    }
  }, [state]);

  useEffect(() => {
    onPreview?.(preview);
  }, [preview, onPreview]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const shown = preview ?? current;

  return (
    <div className={styles.imageForm}>
      <div className={field === "logo" ? styles.thumbLogo : styles.thumbCover}>
        {shown ? <img src={shown} alt="" /> : <span>{field === "logo" ? "Sem logo" : "Sem capa"}</span>}
      </div>
      {enabled ? (
        <form ref={form} action={submit} className={styles.imageSide}>
          <label>
            {label}
            <input
              type="file"
              name={field}
              id={field}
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
          {state?.ok && !preview && <p className="alert ok">Imagem salva.</p>}
          <div className="row">
            <button className="btn acc" disabled={pending || !preview}>
              {pending ? "Enviando…" : "Salvar imagem"}
            </button>
            {current && !preview && (
              <button type="submit" formAction={removeAction} formNoValidate className="btn ghost" disabled={pending}>
                Remover
              </button>
            )}
          </div>
          <p className="mute small" style={{ margin: 0 }}>{hint}</p>
        </form>
      ) : (
        <p className="alert err">O armazenamento de imagens (Vercel Blob) ainda não está ligado a este projeto.</p>
      )}
    </div>
  );
}
