import { NextRequest, NextResponse } from "next/server";
import { logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Ajusta capacidade e/ou abre/fecha as reservas de um dia
export async function POST(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const data = String(b.data ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return NextResponse.json({ erro: "Data inválida." }, { status: 400 });

  const campos: Record<string, unknown> = { data };
  const db = supabaseServidor();

  if (b.capacidade !== undefined) {
    const cap = Number(b.capacidade);
    if (!Number.isInteger(cap) || cap < 0 || cap > 5000)
      return NextResponse.json({ erro: "Capacidade inválida." }, { status: 400 });
    const { data: v } = await db.rpc("vagas_do_dia", { p_data: data });
    if (v && cap < v.ocupadas)
      return NextResponse.json({ erro: `Já existem ${v.ocupadas} pessoas reservadas. A capacidade não pode ser menor.` }, { status: 409 });
    campos.capacidade = cap;
  }
  if (b.abertura_especial !== undefined) {
    if (typeof b.abertura_especial !== "boolean")
      return NextResponse.json({ erro: "A abertura especial deve ser verdadeira ou falsa." }, { status: 400 });
    campos.abertura_especial = b.abertura_especial;
    if (b.abertura_especial && b.reservas_abertas === undefined) campos.reservas_abertas = true;
  }
  if (b.reservas_abertas !== undefined) {
    if (typeof b.reservas_abertas !== "boolean")
      return NextResponse.json({ erro: "O estado das reservas deve ser verdadeiro ou falso." }, { status: 400 });
    campos.reservas_abertas = b.reservas_abertas;
  }

  const { error } = await db.from("configuracao_dia").upsert(campos, { onConflict: "data" });
  if (error && b.abertura_especial !== undefined && /abertura_especial|schema cache/i.test(error.message ?? ""))
    return NextResponse.json({ erro: "Execute supabase/agenda-reservas.sql no SQL Editor do Supabase para ativar a abertura de feriados." }, { status: 409 });
  if (error) return NextResponse.json({ erro: "Não foi possível salvar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
