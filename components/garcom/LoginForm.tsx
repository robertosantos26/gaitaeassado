"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado(true);
    try {
      const res = await fetch("/api/garcom/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo }) });
      const j = await res.json();
      if (!res.ok) { setErro(j.erro || "Não foi possível entrar."); return; }
      router.replace("/garcom"); router.refresh();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(false); }
  }

  return <>
    <header className="g-topo g-garcom-topo"><a className="g-marca" href="/" aria-label="Página inicial do Gaita e Assado"><Image src="/images/logo.jpg" alt="" width={42} height={42} /></a><span className="g-garcom-topo-legenda">Equipe de salão</span></header>
    <main className="g-login g-garcom-login"><section className="g-login-caixa">
      <span className="g-garcom-sinal">ACESSO DA EQUIPE</span>
      <h1>Área dos garçons</h1><p>Entre com o código de acesso gerado pela gestão para hoje.</p>
      <form className="g-form" onSubmit={entrar}>
        <label>Código de acesso<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4}" maxLength={4} required value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" /></label>
        {erro && <p className="g-erro" role="alert">{erro}</p>}
        <button className="g-btn g-btn-principal" disabled={ocupado}>{ocupado ? "Validando código…" : "Acessar reservas"}</button>
      </form>
      <a className="g-garcom-voltar" href="/">Voltar ao site</a>
    </section></main>
  </>;
}


