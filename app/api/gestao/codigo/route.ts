import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Gera o código de 4 dígitos do dia (os garçons usam na Fase 3)
export async function POST(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const data = String(b.data ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return NextResponse.json({ erro: "Data inválida." }, { status: 400 });

  const codigo = String(randomInt(0, 10000)).padStart(4, "0");
  const { error } = await supabaseServidor()
    .from("configuracao_dia")
    .upsert({ data, codigo_garcom: codigo, codigo_gerado_em: new Date().toISOString() }, { onConflict: "data" });
  if (error) return NextResponse.json({ erro: "Não foi possível gerar o código." }, { status: 500 });
  return NextResponse.json({ ok: true, codigo });
}
