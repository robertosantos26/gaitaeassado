"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AbasGestao from "@/components/gestao/Abas";

type Produto = { id: string; nome: string; categoria: string; preco_centavos: number; ativo: boolean; ordem: number };
type Mesa = { numero: number; nome: string; ativa: boolean; lugares: number };
type ReservaMesa = { id: string; codigo: string; nome: string; adultos: number; criancas: number; status: "confirmada" | "compareceu" | "cancelada" | "nao_compareceu" };
type Item = { id: string; nome_produto: string; preco_unit_centavos: number; quantidade: number; status: "ativo" | "cancelado"; motivo_cancelamento: string | null };
type Comanda = { id: string; numero: number; mesa_numero: number; adultos: number; criancas: number; status: "aberta" | "paga" | "cancelada"; criada_em: string; paga_em: string | null; itens: Item[] };
const dinheiro = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const reaisParaCentavos = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);

export default function ComandasGestao({ aba, reservas, data }: { aba: "comandas" | "mesas" | "bebidas" | "montagem"; reservas: ReservaMesa[]; data: string }) {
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
    setComandas(data.comandas); setProdutos(data.produtos); setMesas(data.mesas.map((m: Mesa) => ({ ...m, lugares: Number(m.lugares) || 4 })));
    setPrecos(Object.fromEntries(data.produtos.map((p: Produto) => [p.id, p.preco_centavos ? (p.preco_centavos / 100).toFixed(2).replace(".", ",") : ""])));
  }
  useEffect(() => { carregar().catch(() => setErro("Sem conexão com o sistema.")); }, [reservas]);

  const visiveis = useMemo(() => comandas.filter((c) => c.status === filtro && (!busca || String(c.numero).includes(busca.replace(/\D/g, "")) || String(c.mesa_numero).includes(busca.replace(/\D/g, "")))).slice(0, 80), [comandas, filtro, busca]);
  const plano = useMemo(() => {
    const mesasAtivas = mesas.filter((m) => m.ativa).map((m) => ({ ...m, ocupacao: 0, grupos: [] as { id: string; nome: string; codigo: string; pessoas: number }[] })).sort((a, b) => a.lugares - b.lugares || a.numero - b.numero);
    const grupos = reservas.filter((r) => r.status === "confirmada" || r.status === "compareceu")
      .map((r) => ({ id: r.id, nome: r.nome, codigo: r.codigo, pessoas: r.adultos + r.criancas }))
      .filter((r) => r.pessoas > 0).sort((a, b) => b.pessoas - a.pessoas || a.nome.localeCompare(b.nome, "pt-BR"));
    const semMesa: typeof grupos = [];
    for (const grupo of grupos) {
      const mesa = mesasAtivas.filter((m) => m.lugares - m.ocupacao >= grupo.pessoas)
        .sort((a, b) => (a.lugares - a.ocupacao - grupo.pessoas) - (b.lugares - b.ocupacao - grupo.pessoas) || a.numero - b.numero)[0];
      if (!mesa) { semMesa.push(grupo); continue; }
      mesa.grupos.push(grupo); mesa.ocupacao += grupo.pessoas;
    }
    const capacidade = mesasAtivas.reduce((s, m) => s + m.lugares, 0);
    const alocadas = mesasAtivas.reduce((s, m) => s + m.grupos.reduce((t, g) => t + g.pessoas, 0), 0);
    const capacidadeUsada = mesasAtivas.filter((m) => m.grupos.length > 0).reduce((s, m) => s + m.lugares, 0);
    const porCapacidade = Array.from(new Set(mesasAtivas.map((m) => m.lugares))).sort((a, b) => a - b).map((lugares) => {
      const tipo = mesasAtivas.filter((m) => m.lugares === lugares);
      return { lugares, total: tipo.length, usadas: tipo.filter((m) => m.grupos.length > 0).length };
    });
    return { mesasAtivas, grupos, semMesa, capacidade, alocadas, capacidadeUsada, porCapacidade, pessoas: grupos.reduce((s, g) => s + g.pessoas, 0) };
  }, [mesas, reservas]);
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

  const titulos = { comandas: ["OPERAÇÃO DO SALÃO", "Comandas", "Consulte as contas, confira os lançamentos e encerre o pagamento no caixa."], mesas: ["SALÃO", "Mesas", "Cadastre as mesas, indique quantos lugares têm e defina quais estão disponíveis."], bebidas: ["CARDÁPIO", "Bebidas", "Cadastre bebidas e defina os preços disponíveis aos garçons."], montagem: ["PLANEJAMENTO DO SALÃO", "Montagem de mesas", "Distribuição das reservas confirmadas nas mesas ativas, mantendo cada grupo junto."] } as const;

  return <main className={`g-main g-caixa-comandas ${aba === "montagem" ? "g-main-montagem" : ""}`}>
    <AbasGestao aba={aba} data={data} />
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
      <div className="g-cardapio-tabela">{mesas.map((m) => <div className="g-produto-config g-mesa-config" key={m.numero}><div><b>Mesa {m.numero}</b><small>Número usado nas comandas</small></div><label>Nome<input value={m.nome} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, nome: e.target.value } : x))} /></label><label>Lugares<select value={m.lugares} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, lugares: Number(e.target.value) } : x))} aria-label={`Lugares da mesa ${m.numero}`}>{[2, 4, 6, 8, 10, 12, 16, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}</select></label><label className="g-produto-ativo"><input type="checkbox" checked={m.ativa} onChange={(e) => setMesas((a) => a.map((x) => x.numero === m.numero ? { ...x, ativa: e.target.checked } : x))} />Ativa</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void acao({ acao: "mesa", numero: m.numero, nome: m.nome, ativa: m.ativa, lugares: m.lugares }, `mesa-${m.numero}`)}>{ocupado === `mesa-${m.numero}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
    {aba === "montagem" && <section className="g-montagem-relatorio">
      <h1 className="g-montagem-impressao">Montagem de mesas · {new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</h1>
      <div className="g-montagem-toolbar g-nao-imprimir"><p>Plano para {new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</p><div><button className="g-btn g-btn-claro" onClick={() => router.refresh()}>Atualizar dados</button><button className="g-btn g-btn-principal" onClick={() => window.print()}>Imprimir relatório</button></div></div>
      <div className="g-montagem-indicadores">
        <article><span>Reservas ativas</span><strong>{plano.grupos.length}</strong></article>
        <article><span>Pessoas previstas</span><strong>{plano.pessoas}</strong></article>
        <article><span>Mesas ocupadas</span><strong>{plano.mesasAtivas.filter((m) => m.grupos.length > 0).length}</strong></article>
        <article><span>Capacidade ativa</span><strong>{plano.capacidade} <small>lugares</small></strong></article>
      </div>
      <section className="g-montagem-bloco">
        <div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">RESUMO DA MONTAGEM</span><h2>Mesas por capacidade</h2><p>O sistema acomoda grupos juntos e compartilha uma mesa quando ainda há lugares.</p></div></div>
        {plano.porCapacidade.length ? <div className="g-montagem-tipos">{plano.porCapacidade.map((tipo) => <article key={tipo.lugares}><span className="g-montagem-icone">{tipo.lugares}</span><div><strong>{tipo.total} {tipo.total === 1 ? "mesa" : "mesas"} de {tipo.lugares} lugares</strong><small>{tipo.usadas} em uso</small></div><b>{tipo.total * tipo.lugares} <small>lugares</small></b></article>)}</div> : <p className="g-vazio">Cadastre mesas e capacidades na aba Mesas para montar o relatório.</p>}
      </section>
      <section className="g-montagem-bloco">
        <div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">DISTRIBUIÇÃO</span><h2>Mapa de ocupação</h2></div></div>
        {plano.mesasAtivas.some((m) => m.grupos.length > 0) ? <div className="g-montagem-mapa">{plano.mesasAtivas.filter((m) => m.grupos.length > 0).map((m) => <article key={m.numero}><header><strong>{m.nome}</strong><span>{m.ocupacao} / {m.lugares} lugares</span></header><div className="g-montagem-barra"><i style={{ width: `${Math.min(100, m.ocupacao / m.lugares * 100)}%` }} /></div><ul>{m.grupos.map((g) => <li key={g.id}><span>{g.nome}</span><small>{g.pessoas} {g.pessoas === 1 ? "pessoa" : "pessoas"} · {g.codigo}</small></li>)}</ul></article>)}</div> : <p className="g-vazio">Não há reservas ativas para esta data ou nenhuma mesa ativa com capacidade suficiente.</p>}
      </section>
      {plano.semMesa.length > 0 && <section className="g-montagem-alerta"><h2>Reservas sem mesa compatível ({plano.semMesa.length})</h2><p>Cadastre mesas maiores ou ajuste as capacidades. Cada reserva permanece inteira.</p><ul>{plano.semMesa.map((g) => <li key={g.id}><strong>{g.nome}</strong><span>{g.pessoas} lugares · reserva {g.codigo}</span></li>)}</ul></section>}
      <p className="g-montagem-nota">{plano.alocadas} de {plano.pessoas} pessoas distribuídas · {Math.max(0, plano.capacidadeUsada - plano.alocadas)} lugares livres nas mesas em uso.</p>
    </section>}
    {aba === "bebidas" && <>
    <section className="g-cardapio-gestao" id="cardapio"><div className="g-cardapio-cabecalho"><div><span className="g-comandas-kicker">CARDÁPIO</span><h2>Bebidas e preços</h2><p>Defina o preço antes de liberar o item aos garçons.</p></div></div>
      <form className="g-novo-produto" onSubmit={criarProduto}><label>Nova bebida<input required maxLength={80} placeholder="Nome da bebida" value={novoProduto.nome} onChange={(e) => setNovoProduto((x) => ({ ...x, nome: e.target.value }))} /></label><label>Categoria<input required maxLength={40} list="categorias-bebida" value={novoProduto.categoria} onChange={(e) => setNovoProduto((x) => ({ ...x, categoria: e.target.value }))} /><datalist id="categorias-bebida"><option>Sem álcool</option><option>Vinhos</option><option>Drinks</option></datalist></label><label>Preço (R$)<input required inputMode="decimal" placeholder="0,00" value={novoProduto.preco} onChange={(e) => setNovoProduto((x) => ({ ...x, preco: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><button className="g-btn g-btn-principal" disabled={!!ocupado}>{ocupado === "novo-produto" ? "Cadastrando…" : "Adicionar bebida"}</button></form>
      <div className="g-cardapio-tabela">{produtos.map((p) => <div className="g-produto-config" key={p.id}><div><b>{p.nome}</b><small>{p.categoria}</small></div><label>Preço (R$)<input inputMode="decimal" placeholder="0,00" value={precos[p.id] ?? ""} onChange={(e) => setPrecos((a) => ({ ...a, [p.id]: e.target.value.replace(/[^\d,.]/g, "") }))} /></label><label className="g-produto-ativo"><input type="checkbox" checked={p.ativo} onChange={(e) => setProdutos((a) => a.map((x) => x.id === p.id ? { ...x, ativo: e.target.checked } : x))} />Disponível</label><button className="g-btn g-btn-claro" disabled={!!ocupado} onClick={() => void salvarProduto(p)}>{ocupado === `produto-${p.id}` ? "Salvando…" : "Salvar"}</button></div>)}</div>
    </section>
    </>}
  </main>;
}

