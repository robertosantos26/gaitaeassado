"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AbasGestao from "@/components/gestao/Abas";

type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ativo: boolean; ordem: number };
type Mesa = { numero: number; nome: string; ativa: boolean };
type ReservaMesa = { id: string; codigo: string; nome: string; adultos: number; criancas: number; status: "confirmada" | "compareceu" | "cancelada" | "nao_compareceu" };
type Item = { id: string; garcom: string | null; nome_produto: string; preco_unit_centavos: number; quantidade: number; status: "ativo" | "cancelado"; motivo_cancelamento: string | null };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: "aberta" | "paga" | "cancelada"; criada_em: string; paga_em: string | null; garcom: string | null; itens: Item[] };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const reaisParaCentavos = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);

export default function ComandasGestao({ aba, reservas, data }: { aba: "comandas" | "mesas" | "bebidas" | "montagem"; reservas: ReservaMesa[]; data: string }) {
  const router = useRouter();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [novaMesa, setNovaMesa] = useState("");
  const [novoProduto, setNovoProduto] = useState({ nome: "", categoria: "Cervejas", preco: "" });
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"aberta" | "paga">("aberta");
  const [comandaExpandida, setComandaExpandida] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState("");

  async function carregar() {
    const res = await fetch("/api/gestao/comandas", { cache: "no-store" });
    if (res.status === 401) { router.replace("/gestao/login"); return; }
    const data = await res.json();
    if (!res.ok) { setErro(data.erro || "Não foi possível carregar as comandas."); return; }
    setComandas(data.comandas); setProdutos(data.produtos); setMesas(data.mesas);
    setPrecos(Object.fromEntries(data.produtos.map((p: Produto) => [p.id, p.preco_centavos ? (p.preco_centavos / 100).toFixed(2).replace(".", ",") : ""])));
  }
  useEffect(() => { carregar().catch(() => setErro("Sem conexão com o sistema.")); }, [reservas]);

  const visiveis = useMemo(() => comandas.filter((c) => c.status === filtro && (!busca || (/\d/.test(busca) && (String(c.numero).includes(busca.replace(/\D/g, "")) || String(c.mesa_numero).includes(busca.replace(/\D/g, "")))) || [c.garcom, ...c.itens.map((i) => i.garcom)].some((g) => g?.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR"))))).slice(0, 80), [comandas, filtro, busca]);
  const plano = useMemo(() => {
    const grupos = reservas.filter((r) => r.status === "confirmada" || r.status === "compareceu")
      .map((r) => ({ id: r.id, nome: r.nome, codigo: r.codigo, adultos: r.adultos, criancas: r.criancas, pessoas: r.adultos + r.criancas }))
      .filter((r) => r.pessoas > 0);
    const porTamanho = Array.from(grupos.reduce((mapa, reserva) => {
      const atual = mapa.get(reserva.pessoas) ?? { pessoas: reserva.pessoas, reservas: 0, adultos: 0, criancas: 0 };
      atual.reservas += 1;
      atual.adultos += reserva.adultos;
      atual.criancas += reserva.criancas;
      mapa.set(reserva.pessoas, atual);
      return mapa;
    }, new Map<number, { pessoas: number; reservas: number; adultos: number; criancas: number }>()).values()).sort((a, b) => a.pessoas - b.pessoas);
    return {
      grupos,
      porTamanho,
      pessoas: grupos.reduce((s, g) => s + g.pessoas, 0),
      adultos: grupos.reduce((s, g) => s + g.adultos, 0),
      criancas: grupos.reduce((s, g) => s + g.criancas, 0),
    };
  }, [reservas]);
  function total(c: Comanda) { return c.itens.filter((i) => i.status === "ativo").reduce((s, i) => s + i.preco_unit_centavos * i.quantidade, 0); }
  const porGarcom = useMemo(() => {
    const mapa = new Map<string, { total: number; comandas: Set<string> }>();
    for (const c of comandas.filter((x) => x.status === filtro)) for (const i of c.itens) {
      if (i.status !== "ativo") continue;
      const nome = i.garcom || "Sem registro";
      const atual = mapa.get(nome) ?? { total: 0, comandas: new Set<string>() };
      atual.total += i.preco_unit_centavos * i.quantidade; atual.comandas.add(c.id); mapa.set(nome, atual);
    }
    return Array.from(mapa, ([nome, v]) => ({ nome, total: v.total, comandas: v.comandas.size })).sort((x, y) => y.total - x.total);
  }, [comandas, filtro]);
  const totalSelecionado = comandas.filter((c) => c.status === filtro).reduce((s, c) => s + total(c), 0);

  async function acao(body: object, chave: string, confirmacao?: string) {
    if (confirmacao && !window.confirm(confirmacao)) return;
    setErro(""); setOcupado(chave);
    try {
      const res = await fetch("/api/gestao/comandas", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/gestao/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível salvar."); return; }
      await carregar();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(""); }
  }
  async function salvarProduto(p: Produto) {
    const preco_centavos = reaisParaCentavos(precos[p.id] ?? "");
    if (!Number.isInteger(preco_centavos) || preco_centavos < 0) { setErro(`Confira o preço de ${p.nome}.`); return; }
    await acao({ acao: "preco", produto_id: p.id, preco_centavos, ativo: p.ativo }, `produto-${p.id}`);
  }
  async function criarMesa(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado("nova-mesa");
    try {
      const numero = Number(novaMesa);
      const res = await fetch("/api/gestao/comandas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ numero, nome: `Mesa ${numero}` }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/gestao/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível adicionar a mesa."); return; }
      setNovaMesa(""); await carregar();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(""); }
  }
  async function criarProduto(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setOcupado("novo-produto");
    try {
      const res = await fetch("/api/gestao/comandas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "produto", nome: novoProduto.nome, categoria: novoProduto.categoria, preco_centavos: reaisParaCentavos(novoProduto.preco || "0") }) });
      const data = await res.json();
      if (res.status === 401) { router.replace("/gestao/login"); return; }
      if (!res.ok) { setErro(data.erro || "Não foi possível cadastrar a bebida."); return; }
      setNovoProduto({ nome: "", categoria: "Cervejas", preco: "" }); await carregar();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(""); }
  }
  function cancelarItem(item: Item) {
    const motivo = window.prompt(`Motivo para cancelar ${item.quantidade} × ${item.nome_produto}:`);
    if (!motivo?.trim()) return;
    void acao({ acao: "cancelar_item", item_id: item.id, motivo }, `item-${item.id}`, `Cancelar este lançamento? A alteração ficará registrada.`);
  }

  const titulos = { comandas: ["OPERAÇÃO DO SALÃO", "Comandas"], mesas: ["", "Mesas"], bebidas: ["", "Bebidas e preços"], montagem: ["RESERVAS DO DIA", "Tamanho dos grupos"] } as const;

  return <main className={`g-main g-caixa-comandas ${aba === "montagem" ? "g-main-montagem" : ""}`}>
    <AbasGestao aba={aba} data={data} />
    <section className="g-comandas-capa"><div>{titulos[aba][0] && <span className="g-comandas-kicker">{titulos[aba][0]}</span>}<h1>{titulos[aba][1]}</h1></div>{aba === "comandas" && <div className="g-comandas-total-turno"><span>{filtro === "aberta" ? "Total em aberto" : "Total pago"}</span><strong>{dinheiro(totalSelecionado)}</strong></div>}</section>
    {erro && <p className="g-erro" role="alert">{erro}</p>}
    {aba === "comandas" && <>
    <section className="g-comandas-filtros"><div className="g-comandas-tabs"><button className={filtro === "aberta" ? "ativa" : ""} onClick={() => setFiltro("aberta")}>Abertas ({comandas.filter((c) => c.status === "aberta").length})</button><button className={filtro === "paga" ? "ativa" : ""} onClick={() => setFiltro("paga")}>Pagas recentes</button></div><input type="search" placeholder="Buscar cartão, mesa ou garçom" value={busca} onChange={(e) => setBusca(e.target.value)} /></section>
    {porGarcom.length > 0 && <section className="g-por-garcom" aria-label="Lançamentos por garçom"><h2>Lançamentos por garçom</h2><div>{porGarcom.map((g) => <button type="button" key={g.nome} className={busca === g.nome ? "ativa" : ""} onClick={() => setBusca(busca === g.nome ? "" : g.nome)}><b>{g.nome}</b><span>{dinheiro(g.total)}</span><small>{g.comandas} {g.comandas === 1 ? "cartão" : "cartões"}</small></button>)}</div></section>}
    <section className="g-caixa-comanda-lista">
      {!visiveis.length ? <p className="g-vazio">{filtro === "aberta" ? "Nenhuma comanda aberta." : "Nenhuma comanda paga encontrada."}</p> : visiveis.map((c) => {
         const detalhesAbertos = c.status === "aberta" || comandaExpandida === c.id;
         return <article className={`g-caixa-comanda ${c.status === "paga" ? "paga" : ""} ${c.status === "paga" && detalhesAbertos ? "expandida" : ""}`} key={c.id}>
           {c.status === "paga" ? <button type="button" className="g-caixa-comanda-resumo" aria-expanded={detalhesAbertos} aria-controls={`detalhes-comanda-${c.id}`} onClick={() => setComandaExpandida(detalhesAbertos ? null : c.id)}>
             <span className="g-comanda-resumo-info"><span className="g-comandas-kicker">PAGA</span><strong>Cartão {c.numero}</strong><small>Mesa {c.mesa_numero} · {c.adultos} adultos · {c.criancas} crianças{c.garcom ? ` · aberta por ${c.garcom}` : ""}</small></span>
             <span className="g-caixa-comanda-total">{dinheiro(total(c))}</span><span className="g-comanda-resumo-seta" aria-hidden="true">⌄</span>
           </button> : <header><div><span className="g-comandas-kicker">AGUARDANDO PAGAMENTO</span><h2>Cartão {c.numero}</h2><p>Mesa {c.mesa_numero} · {c.adultos} adultos · {c.criancas} crianças{c.garcom ? ` · aberta por ${c.garcom}` : ""}</p></div><strong className="g-caixa-comanda-total">{dinheiro(total(c))}</strong></header>}
           {detalhesAbertos && <div id={c.status === "paga" ? `detalhes-comanda-${c.id}` : undefined}>
             <div className="g-caixa-linhas">{c.itens.map((i) => <div className={`g-caixa-linha ${i.status === "cancelado" ? "cancelado" : ""}`} key={i.id}><span><b>{i.quantidade} × {i.nome_produto}</b><small>{dinheiro(i.preco_unit_centavos)} cada{i.garcom ? ` · lançado por ${i.garcom}` : ""}{i.motivo_cancelamento ? ` · ${i.motivo_cancelamento}` : ""}</small></span><span>{dinheiro(i.preco_unit_centavos * i.quantidade)}{i.status === "ativo" && c.status === "aberta" && <button className="g-link g-cancelar-lancamento" disabled={!!ocupado} onClick={() => cancelarItem(i)}>Cancelar item</button>}</span></div>)}</div>
             <footer><small>Aberta {new Date(c.criada_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}{c.paga_em ? ` · paga ${new Date(c.paga_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : ""}</small>{c.status === "aberta" && <button className="g-btn g-btn-principal" disabled={!!ocupado || total(c) <= 0} onClick={() => void acao({ acao: "pagar", comanda_id: c.id }, `pagar-${c.id}`, `Confirmar o pagamento de ${dinheiro(total(c))} do cartão ${c.numero}?`)}>{ocupado === `pagar-${c.id}` ? "Finalizando…" : "Confirmar pagamento"}</button>}</footer>
           </div>}
         </article>;
       })}
    </section>
    </>}
    {aba === "mesas" && <>
    <section className="g-cardapio-gestao" id="mesas">
      <form className="g-nova-mesa" onSubmit={criarMesa}><label>Adicionar mesa<input type="number" min={1} max={500} required placeholder="Número" value={novaMesa} onChange={(e) => setNovaMesa(e.target.value)} /></label><button className="g-btn g-btn-claro" disabled={!!ocupado}>{ocupado === "nova-mesa" ? "Adicionando…" : "Adicionar mesa"}</button></form>
      <div className="g-cardapio-tabela">{mesas.map((m) => <div className="g-produto-config g-mesa-config" key={m.numero}><div><b>Mesa {m.numero}</b><small>Número usado nas comandas</small></div><label>Nome<input value={m.nome} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, nome: e.target.value } : x))} /></label><label className="g-produto-ativo"><input type="checkbox" checked={m.ativa} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, ativa: e.target.checked } : x))} />Ativa</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void acao({ acao: "mesa", numero: m.numero, nome: m.nome, ativa: m.ativa }, `mesa-${m.numero}`)}>{ocupado === `mesa-${m.numero}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
    {aba === "montagem" && <section className="g-montagem-relatorio">
      <h1 className="g-montagem-impressao">Reservas por tamanho de grupo · {new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</h1>
      <div className="g-montagem-toolbar g-nao-imprimir"><p>Reservas confirmadas para {new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</p><div><button className="g-btn g-btn-claro" onClick={() => router.refresh()}>Atualizar dados</button><button className="g-btn g-btn-principal" onClick={() => window.print()}>Imprimir relatório</button></div></div>
      <div className="g-montagem-indicadores">
        <article><span>Reservas ativas</span><strong>{plano.grupos.length}</strong></article>
        <article><span>Pessoas previstas</span><strong>{plano.pessoas}</strong></article>
        <article><span>Adultos</span><strong>{plano.adultos}</strong></article>
        <article><span>Crianças</span><strong>{plano.criancas}</strong></article>
      </div>
      <section className="g-montagem-bloco">
        <div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">DISTRIBUIÇÃO DAS RESERVAS</span><h2>Quantidade por número de pessoas</h2></div></div>
        {plano.porTamanho.length ? <div className="g-montagem-tipos">{plano.porTamanho.map((grupo) => <article key={grupo.pessoas}><span className="g-montagem-icone">{grupo.pessoas}</span><div><strong>{grupo.reservas} {grupo.reservas === 1 ? "reserva" : "reservas"} de {grupo.pessoas} {grupo.pessoas === 1 ? "pessoa" : "pessoas"}</strong><small>{grupo.adultos} adultos · {grupo.criancas} crianças</small></div><b>{grupo.reservas * grupo.pessoas} <small>pessoas</small></b></article>)}</div> : <p className="g-vazio">Não há reservas confirmadas para esta data.</p>}
      </section>
    </section>}
    {aba === "bebidas" && <>
    <section className="g-cardapio-gestao" id="cardapio">
      <form className="g-novo-produto" onSubmit={criarProduto}><label>Nova bebida<input required maxLength={80} placeholder="Nome da bebida" value={novoProduto.nome} onChange={(e) => setNovoProduto((x) => ({ ...x, nome: e.target.value }))} /></label><label>Categoria<input required maxLength={40} list="categorias-bebida" value={novoProduto.categoria} onChange={(e) => setNovoProduto((x) => ({ ...x, categoria: e.target.value }))} /><datalist id="categorias-bebida"><option>Águas, Sucos e Refrigerantes</option><option>Cervejas</option><option>Destilados (dose)</option><option>Coquetéis</option><option>Espumantes</option><option>Vinhos Brancos</option><option>Vinhos Tintos</option><option>Jarra e Taça</option><option>Experiência</option></datalist></label><label>Preço (R$)<input required inputMode="decimal" placeholder="0,00" value={novoProduto.preco} onChange={(e) => setNovoProduto((x) => ({ ...x, preco: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><button className="g-btn g-btn-principal" disabled={!!ocupado}>{ocupado === "novo-produto" ? "Cadastrando…" : "Adicionar bebida"}</button></form>
      <div className="g-cardapio-tabela">{produtos.map((p) => <div className="g-produto-config" key={p.id}><div><b>{p.nome}</b><small>{p.categoria}</small></div><label>Preço (R$)<input inputMode="decimal" placeholder="0,00" value={precos[p.id] ?? ""} onChange={(e) => setPrecos((a) => ({ ...a, [p.id]: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><label className="g-produto-ativo"><input type="checkbox" checked={p.ativo} onChange={(e) => setProdutos((a) => a.map((x) => x.id === p.id ? { ...x, ativo: e.target.checked } : x))} />Disponível</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void salvarProduto(p)}>{ocupado === `produto-${p.id}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
  </main>;
}

