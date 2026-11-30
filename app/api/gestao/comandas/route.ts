import { NextRequest, NextResponse } from "next/server";
import { logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const db = supabaseServidor();
  const [comandas, produtos, mesas, adicionais] = await Promise.all([
    db.from("comandas").select("id,numero,mesa_numero,adultos,criancas,status,criada_em,paga_em").order("criada_em", { ascending: false }).limit(150),
    db.from("produtos_bebidas").select("id,nome,categoria,preco_centavos,ativo,ordem").order("ordem").order("nome"),
    db.from("mesas").select("numero,nome,ativa").order("numero"),
    db.from("produto_adicionais").select("id,produto_id,nome,preco_centavos,max_por_bebida,ativo,ordem").order("ordem").order("nome"),
  ]);
  if (comandas.error || produtos.error || mesas.error || adicionais.error) return NextResponse.json({ erro: "Não foi possível carregar comandas, mesas e cardápio." }, { status: 500 });
  const ids = (comandas.data ?? []).map((x) => x.id);
  const { data: lotes, error: loteErro } = ids.length ? await db.from("comanda_lotes").select("id,comanda_id").in("comanda_id", ids) : { data: [], error: null };
  if (loteErro) return NextResponse.json({ erro: "Não foi possível carregar os lançamentos." }, { status: 500 });
  const loteIds = (lotes ?? []).map((x) => x.id);
  const { data: itens, error: itensErro } = loteIds.length ? await db.from("comanda_itens").select("id,lote_id,nome_produto,preco_unit_centavos,adicionais,preco_adicionais_centavos,quantidade,status,motivo_cancelamento,criado_em").in("lote_id", loteIds).order("criado_em") : { data: [], error: null };
  if (itensErro) return NextResponse.json({ erro: "Não foi possível carregar os itens." }, { status: 500 });
  const comandaLotes = new Map((lotes ?? []).map((x) => [x.id, x.comanda_id]));
  const itensPorComanda: Record<string, any[]> = {};
  for (const item of itens ?? []) {
    const id = comandaLotes.get(item.lote_id);
    if (id) (itensPorComanda[id] ??= []).push(item);
  }
  const adicionaisPorProduto = new Map<string, any[]>();
  for (const adicional of adicionais.data ?? []) {
    const lista = adicionaisPorProduto.get(adicional.produto_id) ?? [];
    lista.push(adicional); adicionaisPorProduto.set(adicional.produto_id, lista);
  }
  return NextResponse.json({ comandas: (comandas.data ?? []).map((x) => ({ ...x, itens: itensPorComanda[x.id] ?? [] })), produtos: (produtos.data ?? []).map((p) => ({ ...p, adicionais: adicionaisPorProduto.get(p.id) ?? [] })), mesas: mesas.data ?? [] });
}

export async function POST(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (b.acao === "produto") {
    const nome = String(b.nome ?? "").trim().slice(0, 80);
    const categoria = String(b.categoria ?? "").trim().slice(0, 40);
    const preco = Number(b.preco_centavos ?? 0);
    if (nome.length < 2 || categoria.length < 2 || !Number.isInteger(preco) || preco < 0 || preco > 10000000)
      return NextResponse.json({ erro: "Informe nome, categoria e preço válidos." }, { status: 400 });
    const { error } = await supabaseServidor().from("produtos_bebidas").insert({ nome, categoria, preco_centavos: preco, ativo: true });
    if (error) return NextResponse.json({ erro: "Já existe uma bebida com esse nome ou não foi possível cadastrá-la." }, { status: 409 });
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  if (b.acao === "adicional") {
    const produto_id = String(b.produto_id ?? "");
    const nome = String(b.nome ?? "").trim().slice(0, 60);
    const preco_centavos = Number(b.preco_centavos ?? 0);
    const max_por_bebida = Number(b.max_por_bebida ?? 3);
    if (!/^[0-9a-f-]{36}$/i.test(produto_id) || nome.length < 2 || !Number.isInteger(preco_centavos) || preco_centavos < 0 || preco_centavos > 10000000 || !Number.isInteger(max_por_bebida) || max_por_bebida < 1 || max_por_bebida > 10)
      return NextResponse.json({ erro: "Confira o adicional e seus limites." }, { status: 400 });
    const { error } = await supabaseServidor().from("produto_adicionais").insert({ produto_id, nome, preco_centavos, max_por_bebida, ativo: true });
    if (error) return NextResponse.json({ erro: "Não foi possível cadastrar. Confira se o nome já existe para esta bebida." }, { status: 409 });
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  const numero = Number(b.numero);
  const nome = String(b.nome ?? "").trim().slice(0, 40);
  if (!Number.isInteger(numero) || numero < 1 || numero > 500 || nome.length < 2)
    return NextResponse.json({ erro: "Informe número e nome válidos para a mesa." }, { status: 400 });
  const { error } = await supabaseServidor().from("mesas").insert({ numero, nome, ativa: true });
  if (error) return NextResponse.json({ erro: "Esse número de mesa já existe ou não pôde ser cadastrado." }, { status: 409 });
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const db = supabaseServidor();
  if (b.acao === "preco") {
    const preco = Number(b.preco_centavos);
    if (!/^[0-9a-f-]{36}$/i.test(String(b.produto_id)) || !Number.isInteger(preco) || preco < 0 || preco > 10000000)
      return NextResponse.json({ erro: "Preço inválido." }, { status: 400 });
    const { error } = await db.from("produtos_bebidas").update({ preco_centavos: preco, ativo: Boolean(b.ativo), atualizado_em: new Date().toISOString() }).eq("id", b.produto_id);
    if (error) return NextResponse.json({ erro: "Não foi possível salvar o produto." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (b.acao === "mesa") {
    const numero = Number(b.numero);
    const nome = String(b.nome ?? "").trim().slice(0, 40);
    const ativa = Boolean(b.ativa);
    if (!Number.isInteger(numero) || numero < 1 || nome.length < 2) return NextResponse.json({ erro: "Confira o número e o nome da mesa." }, { status: 400 });
    if (!ativa) {
      const { count, error: consultaErro } = await db.from("comandas").select("id", { count: "exact", head: true }).eq("mesa_numero", numero).eq("status", "aberta");
      if (consultaErro || (count ?? 0) > 0) return NextResponse.json({ erro: "Finalize as comandas abertas dessa mesa antes de desativá-la." }, { status: 409 });
    }
    const { error } = await db.from("mesas").update({ nome, ativa }).eq("numero", numero);
    if (error) return NextResponse.json({ erro: "Não foi possível salvar a mesa." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (b.acao === "salvar_adicional") {
    const id = String(b.id ?? "");
    const nome = String(b.nome ?? "").trim().slice(0, 60);
    const preco_centavos = Number(b.preco_centavos);
    const max_por_bebida = Number(b.max_por_bebida);
    if (!/^[0-9a-f-]{36}$/i.test(id) || nome.length < 2 || !Number.isInteger(preco_centavos) || preco_centavos < 0 || preco_centavos > 10000000 || !Number.isInteger(max_por_bebida) || max_por_bebida < 1 || max_por_bebida > 10)
      return NextResponse.json({ erro: "Confira o adicional e seus limites." }, { status: 400 });
    const { error } = await db.from("produto_adicionais").update({ nome, preco_centavos, max_por_bebida, ativo: Boolean(b.ativo) }).eq("id", id);
    if (error) return NextResponse.json({ erro: "Não foi possível salvar o adicional." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (b.acao === "pagar") {
    if (!/^[0-9a-f-]{36}$/i.test(String(b.comanda_id))) return NextResponse.json({ erro: "Comanda inválida." }, { status: 400 });
    const { data: itens, error: itemError } = await db.from("comandas").select("id,comanda_lotes(comanda_itens(status,quantidade,preco_unit_centavos,preco_adicionais_centavos))").eq("id", b.comanda_id).maybeSingle();
    if (itemError || !itens) return NextResponse.json({ erro: "Comanda não encontrada." }, { status: 404 });
    const total = (itens.comanda_lotes ?? []).flatMap((x: any) => x.comanda_itens ?? []).filter((x: any) => x.status === "ativo").reduce((s: number, x: any) => s + x.quantidade * (x.preco_unit_centavos + x.preco_adicionais_centavos), 0);
    if (total <= 0) return NextResponse.json({ erro: "Não é possível pagar uma comanda sem itens válidos." }, { status: 409 });
    const { data, error } = await db.rpc("pagar_comanda", { p_comanda: b.comanda_id });
    if (error || !data) return NextResponse.json({ erro: "A comanda já foi fechada ou não pôde ser finalizada." }, { status: 409 });
    return NextResponse.json({ ok: true });
  }
  if (b.acao === "cancelar_item") {
    const itemId = String(b.item_id ?? "");
    const motivo = String(b.motivo ?? "").trim().slice(0, 180);
    if (!/^[0-9a-f-]{36}$/i.test(itemId) || motivo.length < 3) return NextResponse.json({ erro: "Informe o motivo do cancelamento." }, { status: 400 });
    const { data, error } = await db.rpc("cancelar_item_comanda", { p_item: itemId, p_motivo: motivo });
    if (error || !data) return NextResponse.json({ erro: "O item não pode ser cancelado nesta comanda." }, { status: 409 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ erro: "Ação inválida." }, { status: 400 });
}

