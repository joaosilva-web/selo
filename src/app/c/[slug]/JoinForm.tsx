"use client";

import { useActionState } from "react";
import { joinProgram, type JoinState } from "@/app/actions/cliente";

export function JoinForm({ slug, requirePhone }: { slug: string; requirePhone: boolean }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinProgram, undefined);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="slug" value={slug} />
      <label>
        Seu nome
        <input name="name" id="name" required maxLength={60} autoComplete="given-name" />
      </label>
      <label>
        {requirePhone ? "Celular" : "Celular (opcional)"}
        <input
          name="phone"
          id="phone"
          type="tel"
          inputMode="tel"
          maxLength={20}
          autoComplete="tel"
          placeholder="(44) 90000-0000"
          required={requirePhone}
        />
      </label>
      <label className="check">
        <input type="checkbox" name="consent" id="consent" required />
        <span>Aceito que a loja guarde meu nome{requirePhone ? ", meu celular" : ""} e meus selos para o programa de fidelidade.</span>
      </label>
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <button className="btn acc big block" disabled={pending}>
        {pending ? "Criando…" : "Criar meu cartão"}
      </button>
    </form>
  );
}
