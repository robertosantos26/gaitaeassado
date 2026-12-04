"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Mesa = { numero: number; nome: string };
type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ativo: boolean; ordem: number };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: string; criada_em: string; garcom: string | null };

export default function ComandasPainel({ onOpen }: { onOpen: (id: string) => void }) {
  const router = useRouter();
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [busca, setBusca] = useState("");
  const [mesaAtual, setMesaAtual] = useState<Mesa | null>(null);
  const [cartao, setCartao] = useState("");
  const [adultos, setAdultos] = useState(1);
  const [criancas, setCriancas] = useState(0);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    const res = await fetch("/api/garcom/comandas", { cache: "no-store" });
    if (res.status === 401) { router.replace("/garcom/login"); return; }
    const data = await res.json();
    if (!res.ok) { setErro(data.erro || "Não foi possível carregar o mapa de mesas."); return; }
    setMesas(data.mesas); setProdutos(data.produtos); setComandas(data.comandas);
  }
  useEffect(() => {
    carregar().catch(() => setErro("Sem conexão. Tente novamente."));
    const t = setInterval(() => document.visibilityState === "visible" && carregar().catch(() => {}), 20000);
    return () => clearInterval(t);
  }, [router]);

  const porMesa = useMemo(() => comandas.reduce<Record<number, Comanda[]>>((r, c) => { (r[c.mesa_numero] ??= []).push(c); return r; }, {}), [comandas]);
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const filtradas = mesas.filter((m) => !termo || String(m.numero).includes(termo) || (porMesa[m.numero] ?? []).some((c) => String(c.numero).includes(termo)));
  const ocupadas = filtradas.filter((m) => (porMesa[m.numero] ?? []).length > 0);
  const livres = filtradas.filter((m) => (porMesa[m.numero] ?? []).length === 0);
  const semPreco = produtos.filter((p) => p.preco_centavos <= 0).length;

  function escolherMesa(m: Mesa) { setErro(""); setCartao(""); setAdultos(1); setCriancas(0); setMesaAtual(m); }
  async function abrir(e: React.FormEvent) {
    e.preventDefault(); if (!mesaAtual) return;
    setErro(""); setOcupado(true);
    try {
      const res = await fetch("/api/garcom/comandas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mesa: mesaAtual.numero, cartao: Number(cartao), adultos, criancas }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível abrir a comanda."); return; }
      setMesaAtual(null); await carregar(); onOpen(data.comanda.id);
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(false); }
  }

  return <main className="g-main g-mapa-mesas">
    <section className="g-mapa-topo"><div><span className="g-garcom-sinal">SALÃO · {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</span><h1>Mesas e comandas</h1></div><label className="g-mapa-busca"><span className="sr-only">Buscar mesa ou comanda</span><input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="search" value={busca} onChange={(e) => setBusca(e.target.value.replace(/\D/g, ""))} placeholder="Nº da mesa ou comanda…" /></label></section>
    {erro && !mesaAtual && <p className="g-erro" role="alert">{erro}</p>}
    {semPreco > 0 && <p className="g-comandas-alerta">{semPreco} bebida(s) sem preço configurado. Peça à gestão para atualizar o cardápio.</p>}
    <section className="g-mapa-secao"><div className="g-mapa-secao-titulo"><h2>Pedidos em andamento</h2><span>{ocupadas.length}</span><small>mesas</small></div>
      {!ocupadas.length ? <p className="g-mapa-vazio">Nenhuma mesa com pedido em andamento.</p> : <div className="g-mesas-grade">{ocupadas.map((m) => {
        const lista = porMesa[m.numero] ?? [];
        const dividida = lista.length > 1;
        return <button key={m.numero} className={`g-mesa-tile ${dividida ? "dividida" : "ocupada"}`} onClick={() => escolherMesa(m)} aria-label={`${m.nome}, ${lista.length} comanda(s) aberta(s)`}>
          {dividida && <svg className="g-mesa-cadeado" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12v11H6z" /></svg>}
          <b>{String(m.numero).padStart(2, "0")}</b><small>{lista.length === 1 ? `Cartão ${lista[0].numero}` : `${lista.length} comandas`}</small>
        </button>;
      })}</div>}
    </section>
    <section className="g-mapa-secao g-mapa-livres"><div className="g-mapa-secao-titulo"><h2>Mesas livres</h2><span>{livres.length}</span><small>disponíveis</small></div>
      {!livres.length ? <p className="g-mapa-vazio">Todas as mesas estão em atendimento.</p> : <div className="g-mesas-grade">{livres.map((m) => <button key={m.numero} className="g-mesa-tile livre" onClick={() => escolherMesa(m)} aria-label={`Abrir comanda na ${m.nome}`}><small>ABRIR</small><b>{String(m.numero).padStart(2, "0")}</b></button>)}</div>}
    </section>
    <div className="g-mapa-legenda"><span><i className="verde" />1 comanda aberta</span><span><i className="amarelo" />Mais de 1 comanda na mesa</span><span><i className="cinza" />Mesa livre</span></div>
    {mesaAtual && <div className="g-modal-fundo" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setMesaAtual(null)}><section className="g-modal-mesa" role="dialog" aria-modal="true" aria-labelledby="titulo-mesa">
      <button type="button" className="g-modal-fechar" onClick={() => setMesaAtual(null)} aria-label="Fechar">×</button>
      <span className="g-garcom-sinal">{mesaAtual.nome.toLocaleUpperCase("pt-BR")}</span><h2 id="titulo-mesa">Comandas da mesa</h2>
      {(porMesa[mesaAtual.numero] ?? []).length > 0 && <div className="g-modal-comandas">{(porMesa[mesaAtual.numero] ?? []).map((c) => <button key={c.id} onClick={() => { setMesaAtual(null); onOpen(c.id); }}><span><b>Continuar cartão {c.numero}</b><small>{c.adultos} adultos · {c.criancas} crianças{c.garcom ? ` · aberta por ${c.garcom}` : ""}</small></span><span>›</span></button>)}</div>}
      <form className="g-form g-form-mesa" onSubmit={abrir}><h3>{porMesa[mesaAtual.numero]?.length ? "Abrir outra comanda nesta mesa" : "Nova comanda"}</h3><label className="g-cartao-campo">Número do cartão<input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="next" maxLength={4} required autoFocus value={cartao} onChange={(e) => setCartao(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Ex.: 27" /></label><div className="g-comandas-pessoas"><label>Adultos<input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="done" maxLength={2} required value={adultos} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setAdultos(Math.min(30, Number(e.target.value.replace(/\D/g, "").slice(0, 2)) || 0))} /></label><label>Crianças<input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="done" maxLength={2} required value={criancas} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setCriancas(Math.min(30, Number(e.target.value.replace(/\D/g, "").slice(0, 2)) || 0))} /></label></div><p className="g-comandas-ajuda">Total: <b>{adultos + criancas} {adultos + criancas === 1 ? "pessoa" : "pessoas"}</b></p>{erro && <p className="g-erro" role="alert">{erro}</p>}<button className="g-btn g-btn-principal" disabled={ocupado || !cartao || Number(cartao) < 1 || adultos + criancas < 1 || adultos + criancas > 30}>{ocupado ? "Abrindo…" : "Abrir comanda"}</button></form>
    </section></div>}
  </main>;
}


