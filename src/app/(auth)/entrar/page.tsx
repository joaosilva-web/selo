import type { Metadata } from "next";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage() {
  return (
    <>
      <h2>Entrar no painel</h2>
      <p className="mute">Acesse o caixa, os clientes e as configurações do seu programa.</p>
      <AuthForm mode="login" />
    </>
  );
}
