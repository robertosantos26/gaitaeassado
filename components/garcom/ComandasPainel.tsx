"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Mesa = { numero: number; nome: string };
type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ativo: boolean; ordem: number };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: string; criada_em: string };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function ComandasPainel() {
  const router = useRouter();
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [mesa, setMesa] = useState("");
  const [adultos, setAdultos] = useState(1);
  const [criancas, setCriancas] = useState(0);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    fetch("/api/garcom/comandas").then(async (res) => {
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      const data = await res.json();
      if (!res.ok) { setErro(data.erro || "Não foi possível carregar as comandas."); return; }
      setMesas(data.mesas); setProdutos(data.produtos); setComandas(data.comandas);
      if (data.mesas.length) setMesa(String(data.mesas[0].numero));
    }).catch(() => setErro("Sem conexão. Tente novamente."));
  }, [router]);

  const contagemMesas = useMemo(() => comandas.reduce<Record<number, number>>((r, c) => { r[c.mesa_numero] = (r[c.mesa_numero] || 0) + 1; return r; }, {}), [comandas]);
  const semPreco = produtos.filter((p) => p.preco_centavos <= 0).length;

  async function abrir(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado(true);
    try {
      const res = await fetch("/api/garcom/comandas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mesa: Number(mesa), adultos, criancas }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível abrir a comanda."); return; }
      router.push(`/garcom/comandas/${data.comanda.id}`);
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(false); }
  }

  return <>
    <header className="g-topo g-garcom-topo"><a className="g-marca" href="/garcom"><strong>Gaita e Assado</strong></a><span className="g-garcom-topo-legenda">Comandas · Equipe de salão</span><a className="g-btn g-btn-claro" href="/garcom">Reservas</a></header>
    <main className="g-main g-comandas-main">
      <section className="g-comandas-capa"><div><span className="g-garcom-sinal">SALÃO · PEDIDOS</span><h1>Comandas</h1><p>Abra uma conta por grupo. Uma mesa pode ter várias comandas.</p></div><div className="g-comandas-total"><strong>{comandas.length}</strong><span>abertas agora</span></div></section>
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <div className="g-comandas-grid">
        <form className="g-comandas-card" onSubmit={abrir}>
          <div className="g-comandas-card-top"><span className="g-comandas-passo">01</span><div><h2>Abrir comanda</h2><p>Identifique a mesa e o grupo.</p></div></div>
          <label>Mesa<select required value={mesa} onChange={(e) => setMesa(e.target.value)}><option value="" disabled>Escolha a mesa</option>{mesas.map((m) => <option key={m.numero} value={m.numero}>{m.nome}{contagemMesas[m.numero] ? ` · ${contagemMesas[m.numero]} aberta(s)` : ""}</option>)}</select></label>
          <div className="g-comandas-pessoas">
            <label>Adultos<input type="number" min={0} max={30} required value={adultos} onChange={(e) => setAdultos(Number(e.target.value))} /></label>
            <label>Crianças<input type="number" min={0} max={30} required value={criancas} onChange={(e) => setCriancas(Number(e.target.value))} /></label>
          </div>
          <p className="g-comandas-ajuda">Total do grupo: <b>{adultos + criancas} {adultos + criancas === 1 ? "pessoa" : "pessoas"}</b></p>
          <button className="g-btn g-btn-principal" disabled={ocupado || !mesas.length || adultos + criancas < 1 || adultos + criancas > 30}>{ocupado ? "Abrindo…" : "Abrir e lançar bebidas"}</button>
          {semPreco > 0 && <p className="g-comandas-alerta">{semPreco} bebida(s) aguardam preço na gestão e não podem ser lançadas.</p>}
        </form>
        <section className="g-comandas-card g-comandas-abertas">
          <div className="g-comandas-card-top"><span className="g-comandas-passo">02</span><div><h2>Em atendimento</h2><p>Toque em uma comanda para continuar o pedido.</p></div></div>
          {!comandas.length ? <p className="g-vazio">Nenhuma comanda aberta por enquanto.</p> : <div className="g-comandas-links">{comandas.map((c) => <a key={c.id} href={`/garcom/comandas/${c.id}`} className="g-comanda-link"><span><b>#{c.numero}</b><small>Mesa {c.mesa_numero} · {c.adultos} adultos, {c.criancas} crianças</small></span><span aria-hidden="true">›</span></a>)}</div>}
        </section>
      </div>
    </main>
  </>;
}

