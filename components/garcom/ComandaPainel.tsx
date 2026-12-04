"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ordem: number };
type Item = { id: string; garcom: string | null; nome_produto: string; preco_unit_centavos: number; quantidade: number; status: "ativo" | "cancelado"; criado_em: string };
type LinhaCarrinho = { produto: Produto; quantidade: number };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: string; criada_em: string; garcom: string | null };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function ComandaPainel({ comanda, itens: itensIniciais, produtos, onVoltar, onAtualizado }: { comanda: Comanda; itens: Item[]; produtos: Produto[]; onVoltar: () => void; onAtualizado: () => void }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  const [carrinho, setCarrinho] = useState<LinhaCarrinho[]>([]);
  const [produtoAtual, setProdutoAtual] = useState<Produto | null>(null);
  const [quantidadeNova, setQuantidadeNova] = useState(1);
  const [quantidadeDigitada, setQuantidadeDigitada] = useState("1");
  const [lote, setLote] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const categorias = useMemo(() => ["Todas", ...Array.from(new Set(produtos.map((p) => p.categoria)))], [produtos]);
  const filtrados = produtos.filter((p) => (categoria === "Todas" || p.categoria === categoria) && p.nome.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR")));
  const totalNovo = carrinho.reduce((s, l) => s + l.produto.preco_centavos * l.quantidade, 0);
  const totalGravado = itensIniciais.filter((i) => i.status === "ativo").reduce((s, i) => s + i.preco_unit_centavos * i.quantidade, 0);
  const totalModal = produtoAtual ? produtoAtual.preco_centavos * quantidadeNova : 0;

  function escolherProduto(p: Produto) { setProdutoAtual(p); setQuantidadeNova(1); setQuantidadeDigitada("1"); setErro(""); }
  function ajustarQuantidadeNova(valor: number) {
    const quantidade = Math.max(1, Math.min(50, valor));
    setQuantidadeNova(quantidade);
    setQuantidadeDigitada(String(quantidade));
  }
  function digitarQuantidadeNova(valor: string) {
    const digitos = valor.replace(/\D/g, "").slice(0, 2);
    const quantidade = digitos ? Math.min(50, Number(digitos)) : 0;
    setQuantidadeDigitada(digitos ? String(quantidade) : "");
    setQuantidadeNova(quantidade);
  }
  function adicionarRascunho() {
    if (!produtoAtual || quantidadeNova < 1 || quantidadeNova > 50) return;
    setCarrinho((atual) => {
      const achou = atual.find((x) => x.produto.id === produtoAtual.id);
      if (achou) return atual.map((x) => x.produto.id === produtoAtual.id ? { ...x, quantidade: Math.min(50, x.quantidade + quantidadeNova) } : x);
      return [...atual, { produto: produtoAtual, quantidade: quantidadeNova }];
    });
    if (!lote) setLote(crypto.randomUUID());
    setProdutoAtual(null);
  }
  function mudarQuantidade(linha: LinhaCarrinho, delta: number) {
    setCarrinho((atual) => atual.map((x) => x.produto.id === linha.produto.id ? { ...x, quantidade: x.quantidade + delta } : x).filter((x) => x.quantidade > 0));
    if (!lote) setLote(crypto.randomUUID());
  }

  async function confirmar() {
    if (!carrinho.length || ocupado) return;
    const resumo = carrinho.map((l) => `${l.quantidade} × ${l.produto.nome}`).join("\n");
    if (!window.confirm(`Confirmar este pedido para o cartão ${comanda.numero}?\n\n${resumo}\n\nTotal: ${dinheiro(totalNovo)}`)) return;
    setErro(""); setOcupado(true);
    const idLote = lote || crypto.randomUUID(); setLote(idLote);
    try {
      const res = await fetch(`/api/garcom/comandas/${comanda.id}/itens`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lote: idLote, itens: carrinho.map((l) => ({ produto_id: l.produto.id, quantidade: l.quantidade })) }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/garcom/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível lançar o pedido. Confira a comanda com o caixa."); return; }
      setCarrinho([]); setLote(""); onAtualizado();
    } catch { setErro("Sem conexão. O pedido pode não ter sido enviado. Confira a comanda antes de tentar novamente."); }
    finally { setOcupado(false); }
  }

  return <>
    <main className="g-main g-comanda-main">
      <section className="g-comanda-titulo"><button type="button" onClick={onVoltar} className="g-garcom-voltar">‹ Voltar ao mapa de mesas</button><div><div><span className="g-garcom-sinal">MESA {comanda.mesa_numero}</span><h1>Cartão <b>{comanda.numero}</b></h1><p>{comanda.adultos} adultos · {comanda.criancas} crianças{comanda.garcom ? ` · aberta por ${comanda.garcom}` : ""}</p></div><div className="g-comanda-total-atual"><small>Total confirmado</small><strong>{dinheiro(totalGravado)}</strong></div></div></section>
      {comanda.status !== "aberta" && <p className="g-erro">Esta comanda foi encerrada. Fale com o caixa para qualquer ajuste.</p>}
      {erro && <p className="g-erro" role="alert">{erro}</p>}
      <div className="g-comanda-colunas">
        <section className="g-comandas-card g-cardapio">
          <div className="g-comandas-card-top"><span className="g-comandas-passo">＋</span><div><h2>Adicionar bebidas</h2><p>Pesquise ou escolha uma categoria.</p></div></div>
          <input className="g-busca-bebida" type="search" placeholder="Buscar bebida pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar bebida" />
          <div className="g-categorias">{categorias.map((c) => <button type="button" key={c} className={`g-categoria ${categoria === c ? "ativa" : ""}`} onClick={() => setCategoria(c)}>{c}</button>)}</div>
          {!produtos.length ? <p className="g-vazio">O cardápio está sem bebidas com preço. Peça à gestão para cadastrar os preços.</p> : !filtrados.length ? <p className="g-vazio">Nenhuma bebida encontrada.</p> : <div className="g-bebidas">{filtrados.map((p) => <article className="g-bebida" key={p.id}><div><h3>{p.nome}</h3><small>{p.categoria}</small><strong>{dinheiro(p.preco_centavos)}</strong></div><button type="button" className="g-bebida-add" aria-label={`Escolher quantidade de ${p.nome}`} onClick={() => escolherProduto(p)}>+</button></article>)}</div>}
        </section>
        <aside className="g-comandas-card g-pedido-card">
          <div className="g-comandas-card-top"><span className="g-comandas-passo">✓</span><div><h2>Revisar pedido</h2><p>Confira antes de enviar à comanda.</p></div></div>
          <div className="g-pedido-gravado"><h3>Já lançados</h3>{itensIniciais.length ? itensIniciais.map((i) => <div className={`g-pedido-linha ${i.status === "cancelado" ? "cancelado" : ""}`} key={i.id}><span>{i.quantidade} × {i.nome_produto}{i.garcom && <small>Lançado por {i.garcom}</small>}{i.status === "cancelado" && <small>Cancelado pelo caixa</small>}</span><b>{dinheiro(i.preco_unit_centavos * i.quantidade)}</b></div>) : <p>Nenhum item lançado.</p>}</div>
          <div className="g-pedido-rascunho"><h3>Novo pedido <small>{carrinho.reduce((s, l) => s + l.quantidade, 0)} itens</small></h3>{carrinho.length ? carrinho.map((l) => <div className="g-pedido-linha" key={l.produto.id}><span>{l.quantidade} × {l.produto.nome}<small>{dinheiro(l.produto.preco_centavos * l.quantidade)}</small></span><div className="g-pedido-qtd"><button type="button" onClick={() => mudarQuantidade(l, -1)} aria-label={`Remover uma unidade de ${l.produto.nome}`}>−</button><b>{l.quantidade}</b><button type="button" onClick={() => mudarQuantidade(l, 1)} aria-label={`Adicionar uma unidade de ${l.produto.nome}`}>+</button></div></div>) : <p>Adicione bebidas para montar o pedido.</p>}</div>
          <div className="g-pedido-total"><span>Total do novo pedido</span><strong>{dinheiro(totalNovo)}</strong></div>
          <button className="g-btn g-btn-principal g-pedido-confirmar" disabled={!carrinho.length || ocupado || comanda.status !== "aberta"} onClick={confirmar}>{ocupado ? "Enviando pedido…" : "Confirmar pedido na comanda"}</button>
          <button type="button" className="g-btn g-btn-claro g-pedido-voltar" onClick={onVoltar}>Voltar ao mapa</button>
        </aside>
      </div>
    </main>
    {produtoAtual && <div className="g-modal-fundo" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setProdutoAtual(null)}><section className="g-modal-produto" role="dialog" aria-modal="true" aria-labelledby="titulo-quantidade">
      <div className="g-modal-produto-cab"><div><span className="g-garcom-sinal">ADICIONAR À COMANDA</span><h2 id="titulo-quantidade">{produtoAtual.nome}</h2><p>{dinheiro(produtoAtual.preco_centavos)} por unidade</p></div><button type="button" className="g-modal-fechar" onClick={() => setProdutoAtual(null)} aria-label="Fechar">×</button></div>
      <div className="g-qtd-bebida"><span>Quantidade</span><div><button type="button" aria-label="Diminuir quantidade" onClick={() => ajustarQuantidadeNova(quantidadeNova - 1)}>−</button><input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="done" maxLength={2} value={quantidadeDigitada} onChange={(e) => digitarQuantidadeNova(e.target.value)} onFocus={(e) => e.currentTarget.select()} aria-label={`Quantidade de ${produtoAtual.nome}`} /><button type="button" aria-label="Aumentar quantidade" onClick={() => ajustarQuantidadeNova(quantidadeNova + 1)}>+</button></div></div>
      <div className="g-modal-produto-rodape"><span>Total<strong>{dinheiro(totalModal)}</strong></span><div><button type="button" className="g-btn g-btn-claro" onClick={() => setProdutoAtual(null)}>Voltar</button><button type="button" className="g-btn g-btn-principal" onClick={adicionarRascunho} disabled={quantidadeNova < 1 || quantidadeNova > 50}>Adicionar bebida</button></div></div>
    </section></div>}
  </>;
}


