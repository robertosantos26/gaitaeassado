import { redirect } from "next/navigation";
import Image from "next/image";
import { logado } from "@/lib/sessao";
import LoginForm from "@/components/gestao/LoginForm";

export const dynamic = "force-dynamic";

export default function Login() {
  if (logado()) redirect("/gestao");
  return (
    <main className="g-login">
      <div className="g-login-caixa">
        <Image src="/images/logo.jpg" alt="" width={72} height={72} className="g-login-logo" />
        <h1>Gestão</h1>
        <p>Acesso restrito à equipe do Gaita e Assado.</p>
        <LoginForm />
      </div>
    </main>
  );
}
