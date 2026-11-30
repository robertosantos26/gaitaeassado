"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const r = await fetch("/api/gestao/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, senha }),
      });
      const j = await r.json();
      if (!j.ok) return setErro(j.erro ?? "Não foi possível entrar.");
      router.replace("/gestao");
      router.refresh();
    } catch {
      setErro("Sem conexão. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={entrar} className="g-form">
      <label>Usuário
        <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" autoFocus />
      </label>
      <label>Senha
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
      </label>
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <button className="g-btn g-btn-principal" disabled={enviando || !usuario || !senha}>
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
