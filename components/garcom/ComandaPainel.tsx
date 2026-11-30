"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ordem: number };
type Item = { id: string; nome_produto: string; preco_unit_centavos: number; quantidade: number; status: "ativo" | "cancelado"; criado_em: string };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: string; criada_em: string };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function ComandaPainel({ comanda, itens: itensIniciais, produtos }: { comanda: Comanda; itens: Item[]; produtos: Produto[] }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  const [carrinho, setCarrinho] = useState<Record<string, number>>({});
  const [lote, setLote] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const categorias = useMemo(() => ["Todas", ...Array.from(new Set(produtos.map((p) => p.categoria)))], [produtos]);
  const filtrados = produtos.filter((p) => (categoria === "Todas" || p.categoria === categoria) && p.nome.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR")));
  const selecionados = Object.entries(carrinho).map(([id, quantidade]) => ({ produto: produtos.find((p) => p.id === id)!, quantidade })).filter((x) => x.produto);
  const totalNovo = selecionados.reduce((s, x) => s + x.produto.preco_centavos * x.quantidade, 0);
  const totalGravado = itensIniciais.filter((i) => i.status === "ativo").reduce((s, i) => s + i.preco_unit_centavos * i.quantidade, 0);

  function mudar(id: string, delta: number) {
    setCarrinho((atual) => {
      const proxima = { ...atual };
      const qtd = (proxima[id] || 0) + delta;
      if (qtd <= 0) delete proxima[id]; else proxima[id] = Math.min(qtd, 50);
      return proxima;
    });
    if (!lote) setLote(crypto.randomUUID());
  }

  async function confirmar() {
    if (!selecionados.length || ocupado) return;
    const resumo = selecionados.map((x) => `${x.quantidade} × ${x.produto.nome}`).join("\n");
    if (!window.confirm(`Confirmar este pedido para a comanda #${comanda.numero}?\n\n${resumo}\n\nTotal: ${dinheiro(totalNovo)}`)) return;
    setErro(""); setOcupado(true);
    const idLote = lote || crypto.randomUUID();
    setLote(idLote);
    try {
      const res = await fetch(`/api/garcom/comandas/${comanda.id}/itens`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lote: idLote, itens: selecionados.map((x) => ({ produto_id: x.produto.id, quantidade: x.quantidade })) }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível lançar o pedido. Confira a comanda com o caixa."); return; }
      setCarrinho({}); setLote(""); router.refresh();
    } catch { setErro("Sem conexão. O pedido pode não ter sido enviado. Confira a comanda antes de tentar novamente."); }
    finally { setOcupado(false); }
  }

  return <>
    <header className="g-topo g-garcom-topo"><a className="g-marca" href="/garcom/comandas"><strong>Gaita e Assado</strong></a><span className="g-garcom-topo-legenda">Mesa {comanda.mesa_numero} · Comanda #{comanda.numero}</span><a className="g-btn g-btn-claro" href="/garcom/comandas">Comandas</a></header>
    <main className="g-main g-comanda-main">
      <section className="g-comanda-titulo"><a href="/garcom/comandas" className="g-garcom-voltar">‹ Todas as comandas</a><div><div><span className="g-garcom-sinal">MESA {comanda.mesa_numero}</span><h1>Comanda <b>#{comanda.numero}</b></h1><p>{comanda.adultos} adultos · {comanda.criancas} crianças</p></div><div className="g-comanda-total-atual"><small>Total confirmado</small><strong>{dinheiro(totalGravado)}</strong></div></div></section>
      {comanda.status !== "aberta" && <p className="g-erro">Esta comanda foi encerrada. Fale com o caixa para qualquer ajuste.</p>}
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <div className="g-comanda-colunas">
        <section className="g-comandas-card g-cardapio">
          <div className="g-comandas-card-top"><span className="g-comandas-passo">＋</span><div><h2>Adicionar bebidas</h2><p>Pesquise ou escolha uma categoria.</p></div></div>
          <input className="g-busca-bebida" type="search" placeholder="Buscar bebida pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar bebida" />
          <div className="g-categorias">{categorias.map((c) => <button type="button" key={c} className={`g-categoria ${categoria === c ? "ativa" : ""}`} onClick={() => setCategoria(c)}>{c}</button>)}</div>
          {!produtos.length ? <p className="g-vazio">O cardápio está sem bebidas com preço. Peça à gestão para cadastrar os preços.</p> : !filtrados.length ? <p className="g-vazio">Nenhuma bebida encontrada.</p> : <div className="g-bebidas">{filtrados.map((p) => <article className="g-bebida" key={p.id}><div><h3>{p.nome}</h3><small>{p.categoria}</small><strong>{dinheiro(p.preco_centavos)}</strong></div><button type="button" className="g-bebida-add" aria-label={`Adicionar ${p.nome}`} onClick={() => mudar(p.id, 1)}>{carrinho[p.id] ? <span>{carrinho[p.id]} <b>+</b></span> : "+"}</button></article>)}</div>}
        </section>
        <aside className="g-comandas-card g-pedido-card">
          <div className="g-comandas-card-top"><span className="g-comandas-passo">✓</span><div><h2>Revisar pedido</h2><p>Confira antes de enviar à comanda.</p></div></div>
          <div className="g-pedido-gravado"><h3>Já lançados</h3>{itensIniciais.length ? itensIniciais.map((i) => <div className={`g-pedido-linha ${i.status === "cancelado" ? "cancelado" : ""}`} key={i.id}><span>{i.quantidade} × {i.nome_produto}{i.status === "cancelado" && <small>Cancelado pelo caixa</small>}</span><b>{dinheiro(i.preco_unit_centavos * i.quantidade)}</b></div>) : <p>Nenhum item lançado.</p>}</div>
          <div className="g-pedido-rascunho"><h3>Novo pedido <small>{selecionados.reduce((s, x) => s + x.quantidade, 0)} itens</small></h3>{selecionados.length ? selecionados.map(({ produto, quantidade }) => <div className="g-pedido-linha" key={produto.id}><span>{produto.nome}<small>{dinheiro(produto.preco_centavos)} cada</small></span><div className="g-pedido-qtd"><button type="button" onClick={() => mudar(produto.id, -1)} aria-label={`Remover ${produto.nome}`}>−</button><b>{quantidade}</b><button type="button" onClick={() => mudar(produto.id, 1)} aria-label={`Adicionar ${produto.nome}`}>+</button></div></div>) : <p>Adicione bebidas para montar o pedido.</p>}</div>
          <div className="g-pedido-total"><span>Total do novo pedido</span><strong>{dinheiro(totalNovo)}</strong></div>
          <button className="g-btn g-btn-principal g-pedido-confirmar" disabled={!selecionados.length || ocupado || comanda.status !== "aberta"} onClick={confirmar}>{ocupado ? "Enviando pedido…" : "Confirmar pedido na comanda"}</button>
          <a className="g-btn g-btn-claro g-pedido-voltar" href="/garcom/comandas">Voltar às comandas</a>
        </aside>
      </div>
    </main>
  </>;
}

