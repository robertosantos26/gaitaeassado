"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [etapa, setEtapa] = useState<"codigo" | "nome">("codigo");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado(true);
    try {
      const res = await fetch("/api/garcom/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(etapa === "codigo" ? { codigo } : { codigo, nome }) });
      const j = await res.json();
      if (!res.ok) { setErro(j.erro || "Não foi possível entrar."); return; }
      if (etapa === "codigo") { setEtapa("nome"); return; }
      router.replace("/garcom"); router.refresh();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(false); }
  }

  return <>
    <header className="g-topo g-garcom-topo"><a className="g-marca" href="/" aria-label="Página inicial do Gaita e Assado"><Image src="/images/logo.jpg" alt="" width={42} height={42} /></a><span className="g-garcom-topo-legenda">Equipe de salão</span></header>
    <main className="g-login g-garcom-login"><section className="g-login-caixa">
      <span className="g-garcom-sinal">ACESSO DA EQUIPE</span>
      <h1>Área dos garçons</h1>
      <p>{etapa === "codigo" ? "Entre com o código de acesso gerado pela gestão para hoje." : "Código confirmado. Agora informe seu nome: todos os pedidos que você lançar ficam registrados com ele."}</p>
      <form className="g-form" onSubmit={entrar}>
        {etapa === "codigo"
          ? <label>Código de acesso<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4}" maxLength={4} required autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" /></label>
          : <label>Seu nome<input type="text" autoComplete="given-name" autoCapitalize="words" maxLength={30} minLength={2} required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: João" /></label>}
        {erro && <p className="g-erro" role="alert">{erro}</p>}
        <button className="g-btn g-btn-principal" disabled={ocupado || (etapa === "nome" && nome.trim().length < 2)}>{ocupado ? (etapa === "codigo" ? "Validando código…" : "Entrando…") : (etapa === "codigo" ? "Continuar" : "Acessar o salão")}</button>
        {etapa === "nome" && <button type="button" className="g-garcom-voltar" onClick={() => { setEtapa("codigo"); setErro(""); }}>‹ Trocar código</button>}
      </form>
      <a className="g-garcom-voltar" href="/">Voltar ao site</a>
    </section></main>
  </>;
}
