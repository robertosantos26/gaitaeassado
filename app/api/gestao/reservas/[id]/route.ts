import { NextRequest, NextResponse } from "next/server";
import { logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const CONTA = ["confirmada", "compareceu"];
const STATUS = ["confirmada", "cancelada", "compareceu", "nao_compareceu"];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const status = String(b.status ?? "");
  if (!STATUS.includes(status)) return NextResponse.json({ erro: "Status inválido." }, { status: 400 });

  const db = supabaseServidor();
  const { data: r } = await db.from("reservas").select("*").eq("id", params.id).single();
  if (!r) return NextResponse.json({ erro: "Reserva não encontrada." }, { status: 404 });

  // Reativar uma reserva cancelada só vale se ainda couber no dia
  if (CONTA.includes(status) && !CONTA.includes(r.status)) {
    const { data: v } = await db.rpc("vagas_do_dia", { p_data: r.data });
    if (v && v.restantes < r.adultos + r.criancas)
      return NextResponse.json({ erro: `Sem vagas para reativar (restam ${v.restantes}).` }, { status: 409 });
  }
  const { error } = await db.from("reservas").update({ status }).eq("id", params.id);
  if (error) return NextResponse.json({ erro: "Não foi possível atualizar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
