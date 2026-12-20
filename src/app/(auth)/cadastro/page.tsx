import type { Metadata } from "next";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Criar conta" };

export default function CadastroPage() {
  return (
    <>
      <h2>Crie o programa de fidelidade da sua loja</h2>
      <p className="mute">Em poucos minutos você tem um QR code pronto para colocar no balcão.</p>
      <AuthForm mode="signup" />
    </>
  );
}
