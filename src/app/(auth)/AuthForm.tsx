"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, signup, type FormState } from "@/app/actions/auth";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    mode === "login" ? login : signup,
    undefined,
  );
  return (
    <form action={action} className="stack">
      {mode === "signup" && (
        <label>
          Nome do estabelecimento
          <input name="name" id="name" required autoComplete="organization" placeholder="Café Grão" />
        </label>
      )}
      <label>
        E-mail
        <input name="email" id="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Senha
        <input
          name="password"
          id="password"
          type="password"
          required
          minLength={mode === "signup" ? 8 : 1}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
        />
      </label>
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <button className="btn acc block" disabled={pending}>
        {pending ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}
      </button>
      <p className="mute small" style={{ textAlign: "center", margin: 0 }}>
        {mode === "signup" ? (
          <>Já tem conta? <Link href="/entrar">Entrar</Link></>
        ) : (
          <>Ainda não tem conta? <Link href="/cadastro">Criar conta</Link></>
        )}
      </p>
    </form>
  );
}
