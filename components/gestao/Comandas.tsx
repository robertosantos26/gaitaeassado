"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AbasGestao from "@/components/gestao/Abas";

type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ativo: boolean; ordem: number };
type Mesa = { numero: number; nome: string; ativa: boolean };
type Item = { id: string; nome_produto: string; preco_unit_centavos: number; quantidade: number; status: "ativo" | "cancelado"; motivo_cancelamento: string | null };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: "aberta" | "paga" | "cancelada"; criada_em: string; paga_em: string | null; itens: Item[] };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const reaisParaCentavos = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);

export default function ComandasGestao({ aba }: { aba: "comandas" | "mesas" | "bebidas" }) {
  const router = useRouter();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [novaMesa, setNovaMesa] = useState("");
  const [novoProduto, setNovoProduto] = useState({ nome: "", categoria: "Sem álcool", preco: "" });
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"aberta" | "paga">("aberta");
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
  useEffect(() => { carregar().catch(() => setErro("Sem conexão com o sistema.")); }, []);

  const visiveis = useMemo(() => comandas.filter((c) => c.status === filtro && (!busca || String(c.numero).includes(busca.replace(/\D/g, "")) || String(c.mesa_numero).includes(busca.replace(/\D/g, "")))).slice(0, 80), [comandas, filtro, busca]);
  function total(c: Comanda) { return c.itens.filter((i) => i.status === "ativo").reduce((s, i) => s + i.preco_unit_centavos * i.quantidade, 0); }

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
      setNovoProduto({ nome: "", categoria: "Sem álcool", preco: "" }); await carregar();
    } catch { setErro("Sem conexão. Tente novamente."); }
    finally { setOcupado(""); }
  }
  function cancelarItem(item: Item) {
    const motivo = window.prompt(`Motivo para cancelar ${item.quantidade} × ${item.nome_produto}:`);
    if (!motivo?.trim()) return;
    void acao({ acao: "cancelar_item", item_id: item.id, motivo }, `item-${item.id}`, `Cancelar este lançamento? A alteração ficará registrada.`);
  }

  const titulos = { comandas: ["OPERAÇÃO DO SALÃO", "Comandas", "Consulte as contas, confira os lançamentos e encerre o pagamento no caixa."], mesas: ["SALÃO", "Mesas", "Gerencie as mesas disponíveis para abrir comandas."], bebidas: ["CARDÁPIO", "Bebidas", "Cadastre bebidas e defina os preços disponíveis aos garçons."] } as const;

  return <main className="g-main g-caixa-comandas">
    <AbasGestao aba={aba} />
    <section className="g-comandas-capa"><div><span className="g-comandas-kicker">{titulos[aba][0]}</span><h1>{titulos[aba][1]}</h1><p>{titulos[aba][2]}</p></div></section>
    {erro && <p className="g-erro" role="alert">{erro}</p>}
    {aba === "comandas" && <>
    <section className="g-comandas-filtros"><div className="g-comandas-tabs"><button className={filtro === "aberta" ? "ativa" : ""} onClick={() => setFiltro("aberta")}>Abertas ({comandas.filter((c) => c.status === "aberta").length})</button><button className={filtro === "paga" ? "ativa" : ""} onClick={() => setFiltro("paga")}>Pagas recentes</button></div><input type="search" placeholder="Buscar número ou mesa" value={busca} onChange={(e) => setBusca(e.target.value)} /></section>
    <section className="g-caixa-comanda-lista">
      {!visiveis.length ? <p className="g-vazio">{filtro === "aberta" ? "Nenhuma comanda aberta." : "Nenhuma comanda paga encontrada."}</p> : visiveis.map((c) => <article className="g-caixa-comanda" key={c.id}>
        <header><div><span className="g-comandas-kicker">{c.status === "aberta" ? "AGUARDANDO PAGAMENTO" : "PAGA"}</span><h2>Comanda #{c.numero}</h2><p>Mesa {c.mesa_numero} · {c.adultos} adultos · {c.criancas} crianças</p></div><strong className="g-caixa-comanda-total">{dinheiro(total(c))}</strong></header>
        <div className="g-caixa-linhas">{c.itens.map((i) => <div className={`g-caixa-linha ${i.status === "cancelado" ? "cancelado" : ""}`} key={i.id}><span><b>{i.quantidade} × {i.nome_produto}</b><small>{dinheiro(i.preco_unit_centavos)} cada{i.motivo_cancelamento ? ` · ${i.motivo_cancelamento}` : ""}</small></span><span>{dinheiro(i.preco_unit_centavos * i.quantidade)}{i.status === "ativo" && c.status === "aberta" && <button className="g-link g-cancelar-lancamento" disabled={!!ocupado} onClick={() => cancelarItem(i)}>Cancelar item</button>}</span></div>)}</div>
        <footer><small>Aberta {new Date(c.criada_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}{c.paga_em ? ` · paga ${new Date(c.paga_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : ""}</small>{c.status === "aberta" && <button className="g-btn g-btn-principal" disabled={!!ocupado || total(c) <= 0} onClick={() => void acao({ acao: "pagar", comanda_id: c.id }, `pagar-${c.id}`, `Confirmar o pagamento de ${dinheiro(total(c))} da comanda #${c.numero}?`)}>{ocupado === `pagar-${c.id}` ? "Finalizando…" : "Confirmar pagamento"}</button>}</footer>
      </article>)}
    </section>
    </>}
    {aba === "mesas" && <>
    <section className="g-cardapio-gestao" id="mesas"><div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">SALÃO</span><h2>Mesas</h2><p>Ative somente as mesas disponíveis para abrir comandas.</p></div></div>
      <form className="g-nova-mesa" onSubmit={criarMesa}><label>Adicionar mesa<input type="number" min={1} max={500} required placeholder="Número" value={novaMesa} onChange={(e) => setNovaMesa(e.target.value)} /></label><button className="g-btn g-btn-claro" disabled={!!ocupado}>{ocupado === "nova-mesa" ? "Adicionando…" : "Adicionar mesa"}</button></form>
      <div className="g-cardapio-tabela">{mesas.map((m) => <div className="g-produto-config g-mesa-config" key={m.numero}><div><b>Mesa {m.numero}</b><small>Número usado nas comandas</small></div><label>Nome<input value={m.nome} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, nome: e.target.value } : x))} /></label><label className="g-produto-ativo"><input type="checkbox" checked={m.ativa} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, ativa: e.target.checked } : x))} />Ativa</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void acao({ acao: "mesa", numero: m.numero, nome: m.nome, ativa: m.ativa }, `mesa-${m.numero}`)}>{ocupado === `mesa-${m.numero}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
    {aba === "bebidas" && <>
    <section className="g-cardapio-gestao" id="cardapio"><div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">CARDÁPIO</span><h2>Bebidas e preços</h2><p>Defina o preço antes de liberar o item aos garçons.</p></div></div>
      <form className="g-novo-produto" onSubmit={criarProduto}><label>Nova bebida<input required maxLength={80} placeholder="Nome da bebida" value={novoProduto.nome} onChange={(e) => setNovoProduto((x) => ({ ...x, nome: e.target.value }))} /></label><label>Categoria<input required maxLength={40} list="categorias-bebida" value={novoProduto.categoria} onChange={(e) => setNovoProduto((x) => ({ ...x, categoria: e.target.value }))} /><datalist id="categorias-bebida"><option>Sem álcool</option><option>Vinhos</option><option>Drinks</option></datalist></label><label>Preço (R$)<input required inputMode="decimal" placeholder="0,00" value={novoProduto.preco} onChange={(e) => setNovoProduto((x) => ({ ...x, preco: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><button className="g-btn g-btn-principal" disabled={!!ocupado}>{ocupado === "novo-produto" ? "Cadastrando…" : "Adicionar bebida"}</button></form>
      <div className="g-cardapio-tabela">{produtos.map((p) => <div className="g-produto-config" key={p.id}><div><b>{p.nome}</b><small>{p.categoria}</small></div><label>Preço (R$)<input inputMode="decimal" placeholder="0,00" value={precos[p.id] ?? ""} onChange={(e) => setPrecos((a) => ({ ...a, [p.id]: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><label className="g-produto-ativo"><input type="checkbox" checked={p.ativo} onChange={(e) => setProdutos((a) => a.map((x) => x.id === p.id ? { ...x, ativo: e.target.checked } : x))} />Disponível</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void salvarProduto(p)}>{ocupado === `produto-${p.id}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
  </main>;
}

