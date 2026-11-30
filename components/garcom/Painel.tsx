"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Reserva = { id: string; codigo: string; nome: string; telefone: string; adultos: number; criancas: number; idades_criancas: number[]; observacoes: string | null; status: "confirmada" | "compareceu" | "cancelada" | "nao_compareceu" };
const rotulo = { confirmada: "Aguardando", compareceu: "Chegou", cancelada: "Cancelada", nao_compareceu: "Não veio" };
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const fone = (t: string) => t.length === 11 ? `(${t.slice(0,2)}) ${t.slice(2,7)}-${t.slice(7)}` : t;

export default function PainelGarcom({ reservas, data }: { reservas: Reserva[]; data: string }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [filtro, setFiltro] = useState<"todas" | "aguardando" | "chegaram">("todas");
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30000);
    return () => clearInterval(timer);
  }, [router]);
  const ativos = reservas.filter((r) => r.status === "confirmada" || r.status === "compareceu");
  const pessoas = ativos.reduce((s, r) => s + r.adultos + r.criancas, 0);
  const lista = ativos.filter((r) => filtro === "todas" || (filtro === "aguardando" ? r.status === "confirmada" : r.status === "compareceu"));
  async function chegou(id: string) {
    setErro(""); setOcupado(id);
    try {
      const res = await fetch(`/api/garcom/reservas/${id}`, { method: "PATCH" });
      const j = await res.json();
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      if (!res.ok) { setErro(j.erro || "Não foi possível marcar a chegada."); return; }
      router.refresh();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(""); }
  }
  async function sair() { await fetch("/api/garcom/logout", { method: "POST" }); router.replace("/garcom/login"); router.refresh(); }
  return <>
    <header className="g-topo g-garcom-topo"><a className="g-marca" href="/"><Image src="/images/logo.jpg" alt="" width={42} height={42} /><strong>Gaita e Assado</strong></a><span className="g-garcom-topo-legenda">Equipe de salão</span><a className="g-btn g-btn-claro" href="/garcom/comandas">Comandas</a><button className="g-btn g-btn-claro" onClick={sair}>Sair</button></header>
    <main className="g-main g-garcom">
      <section className="g-garcom-abertura"><div><p className="g-meta">{new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p><h1>Reservas de hoje</h1></div><div className="g-garcom-resumo"><strong>{ativos.length}</strong><span>reservas · {pessoas} pessoas</span></div></section>
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <section className="g-lista"><div className="g-lista-topo"><h2>Lista de clientes</h2><select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} aria-label="Filtrar reservas"><option value="todas">Todas</option><option value="aguardando">Aguardando chegada</option><option value="chegaram">Já chegaram</option></select></div>
        {lista.length === 0 ? <p className="g-vazio">{ativos.length ? "Nenhuma reserva neste filtro." : "Ainda não há reservas para hoje."}</p> : lista.map((r) => <article key={r.id} className={`g-reserva st-${r.status}`}>
          <div className="g-reserva-topo"><div><h3>{r.nome}</h3><p className="g-meta">Reserva <b>{r.codigo}</b> · {r.telefone && <a href={`https://wa.me/${r.telefone.length <= 11 ? "55" + r.telefone : r.telefone}`} target="_blank" rel="noreferrer">{fone(r.telefone)}</a>}</p></div><span className={`g-selo st-${r.status}`}>{rotulo[r.status]}</span></div>
          <p className="g-pessoas">{plural(r.adultos + r.criancas, "pessoa", "pessoas")} <span>({plural(r.adultos, "adulto", "adultos")}{r.criancas > 0 && `, ${plural(r.criancas, "criança", "crianças")}`})</span></p>
          {r.idades_criancas?.length > 0 && <p className="g-meta">Idades: {r.idades_criancas.map((i) => i === 0 ? "menor de 1 ano" : `${i} ${i === 1 ? "ano" : "anos"}`).join(", ")}</p>}
          {r.observacoes && <p className="g-obs">Observação: {r.observacoes}</p>}
          {r.status === "confirmada" && <button className="g-btn g-btn-principal g-garcom-chegou" disabled={!!ocupado} onClick={() => chegou(r.id)}>{ocupado === r.id ? "Salvando…" : "Marcar chegada"}</button>}
        </article>)}
      </section>
    </main>
  </>;
}

