import { NextResponse } from "next/server";
import { garcomLogado, hojeSP } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function PATCH(_req: Request, { params }: { params: { id: string } }) {
  if (!garcomLogado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const db = supabaseServidor();
  const { data: reserva, error: consultaErro } = await db.from("reservas").select("id,data,status").eq("id", params.id).maybeSingle();
  if (consultaErro) return NextResponse.json({ erro: "Não foi possível localizar a reserva." }, { status: 500 });
  if (!reserva || reserva.data !== hojeSP()) return NextResponse.json({ erro: "Reserva não encontrada para hoje." }, { status: 404 });
  if (reserva.status === "compareceu") return NextResponse.json({ ok: true });
  if (reserva.status !== "confirmada") return NextResponse.json({ erro: "Esta reserva não pode ser marcada como chegada." }, { status: 409 });
  const { error } = await db.from("reservas").update({ status: "compareceu" }).eq("id", params.id).eq("data", hojeSP()).eq("status", "confirmada");
  if (error) return NextResponse.json({ erro: "Não foi possível marcar a chegada." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

