"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginGarcom() {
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
  return <main className="g-login"><section className="g-login-caixa">
    <Image src="/images/logo.jpg" alt="Gaita e Assado" width={72} height={72} className="g-login-logo" />
    <h1>Acesso dos garçons</h1><p>Use o código do dia fornecido pela gestão.</p>
    <form className="g-form" onSubmit={entrar}>
      <label>Código de 4 números<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4}" maxLength={4} required value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <button className="g-btn g-btn-principal" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
    </form>
  </section></main>;
}

