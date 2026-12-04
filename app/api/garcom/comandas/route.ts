import { NextRequest, NextResponse } from "next/server";
import { garcomAtual, garcomLogado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!garcomLogado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const db = supabaseServidor();
  const [mesas, produtos, comandas] = await Promise.all([
    db.from("mesas").select("numero,nome").eq("ativa", true).order("numero"),
    db.from("produtos_bebidas").select("id,nome,categoria,preco_centavos,ativo,ordem").eq("ativo", true).order("ordem").order("nome"),
    db.from("comandas").select("id,numero,mesa_numero,adultos,criancas,status,criada_em,garcom").eq("status", "aberta").order("criada_em", { ascending: false }).limit(60),
  ]);
  if (mesas.error || produtos.error || comandas.error) return NextResponse.json({ erro: "Não foi possível carregar mesas, cardápio e comandas." }, { status: 500 });
  return NextResponse.json({ mesas: mesas.data, produtos: produtos.data, comandas: comandas.data });
}

export async function POST(req: NextRequest) {
  const garcom = garcomAtual();
  if (!garcom) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const mesa = Number(b.mesa);
  const cartao = Number(b.cartao);
  const adultos = Number(b.adultos);
  const criancas = Number(b.criancas);
  if (!Number.isInteger(cartao) || cartao < 1 || cartao > 9999)
    return NextResponse.json({ erro: "Digite o número do cartão (de 1 a 9999)." }, { status: 400 });
  if (![mesa, adultos, criancas].every(Number.isInteger) || mesa < 1 || adultos < 0 || criancas < 0 || adultos + criancas < 1 || adultos + criancas > 30)
    return NextResponse.json({ erro: "Informe a mesa e de 1 a 30 pessoas." }, { status: 400 });
  const { data, error } = await supabaseServidor().rpc("abrir_comanda", { p_mesa: mesa, p_numero: cartao, p_adultos: adultos, p_criancas: criancas, p_garcom: garcom.nome });
  if (error?.message?.includes("Cartão já está em uso"))
    return NextResponse.json({ erro: `O cartão ${cartao} já está em uso numa comanda aberta. Confira o número ou peça ao caixa para fechar a comanda anterior.` }, { status: 409 });
  if (error || !data) return NextResponse.json({ erro: error?.message?.includes("Mesa indisponível") ? "Mesa indisponível." : "Não foi possível abrir a comanda. Confira se a migração cartao-garcom.sql foi executada." }, { status: 500 });
  return NextResponse.json({ ok: true, comanda: data }, { status: 201 });
}
