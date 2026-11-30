import { NextRequest, NextResponse } from "next/server";
import { garcomLogado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!garcomLogado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const lote = String(b.lote ?? "");
  const itens = Array.isArray(b.itens) ? b.itens : [];
  if (!/^[0-9a-f-]{36}$/i.test(lote) || !itens.length || itens.length > 30 || itens.some((x: any) => !/^[0-9a-f-]{36}$/i.test(String(x.produto_id)) || !Number.isInteger(Number(x.quantidade)) || Number(x.quantidade) < 1 || Number(x.quantidade) > 50 || (x.adicionais !== undefined && (!Array.isArray(x.adicionais) || x.adicionais.length > 20 || x.adicionais.some((a: any) => !/^[0-9a-f-]{36}$/i.test(String(a.adicional_id)) || !Number.isInteger(Number(a.quantidade)) || Number(a.quantidade) < 1 || Number(a.quantidade) > 10)))))
    return NextResponse.json({ erro: "Revise os itens e as quantidades do pedido." }, { status: 400 });
  const { data, error } = await supabaseServidor().rpc("adicionar_itens_comanda", { p_comanda: params.id, p_lote: lote, p_itens: itens });
  if (error) return NextResponse.json({ erro: error.message.includes("fechada") ? "Esta comanda já foi fechada." : "Não foi possível confirmar. Revise o cardápio e tente novamente." }, { status: 409 });
  return NextResponse.json({ ok: true, repetido: Boolean(data?.repetido) });
}

