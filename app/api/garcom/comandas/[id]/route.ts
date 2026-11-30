import { NextResponse } from "next/server";
import { garcomLogado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!garcomLogado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const db = supabaseServidor();
  const { data: comanda, error } = await db.from("comandas").select("id,numero,mesa_numero,adultos,criancas,status,criada_em").eq("id", params.id).maybeSingle();
  if (error || !comanda) return NextResponse.json({ erro: "Comanda não encontrada." }, { status: 404 });
  const { data: lotes, error: loteErro } = await db.from("comanda_lotes").select("id").eq("comanda_id", params.id);
  if (loteErro) return NextResponse.json({ erro: "Não foi possível carregar os lançamentos." }, { status: 500 });
  const ids = (lotes ?? []).map((x) => x.id);
  const [itens, produtos] = await Promise.all([
    ids.length ? db.from("comanda_itens").select("id,nome_produto,preco_unit_centavos,preco_adicionais_centavos,adicionais,quantidade,status,criado_em").in("lote_id", ids).order("criado_em") : Promise.resolve({ data: [], error: null }),
    db.from("produtos_bebidas").select("id,nome,categoria,preco_centavos,ativo,ordem").eq("ativo", true).gt("preco_centavos", 0).order("ordem").order("nome"),
  ]);
  if (itens.error || produtos.error) return NextResponse.json({ erro: "Não foi possível carregar os itens da comanda." }, { status: 500 });
  const produtoIds = (produtos.data ?? []).map((p) => p.id);
  const { data: adicionais, error: adicionaisErro } = produtoIds.length
    ? await db.from("produto_adicionais").select("id,produto_id,nome,preco_centavos,max_por_bebida,ordem").in("produto_id", produtoIds).eq("ativo", true).order("ordem").order("nome")
    : { data: [], error: null };
  if (adicionaisErro) return NextResponse.json({ erro: "Não foi possível carregar os adicionais." }, { status: 500 });
  const porProduto = new Map<string, any[]>();
  for (const adicional of adicionais ?? []) {
    const lista = porProduto.get(adicional.produto_id) ?? [];
    lista.push(adicional); porProduto.set(adicional.produto_id, lista);
  }
  return NextResponse.json({ comanda, itens: itens.data ?? [], produtos: (produtos.data ?? []).map((p) => ({ ...p, adicionais: porProduto.get(p.id) ?? [] })) });
}

