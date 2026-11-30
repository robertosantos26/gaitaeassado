import { NextRequest, NextResponse } from "next/server";
import { COOKIE_GARCOM, criarTokenGarcom, iguais, hojeSP } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const codigo = String(b.codigo ?? "").trim();
  if (!/^\d{4}$/.test(codigo))
    return NextResponse.json({ ok: false, erro: "Digite o código de 4 números." }, { status: 400 });

  const data = hojeSP();
  const { data: config, error } = await supabaseServidor()
    .from("configuracao_dia").select("codigo_garcom").eq("data", data).maybeSingle();
  if (error || !config?.codigo_garcom || !iguais(codigo, String(config.codigo_garcom))) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return NextResponse.json({ ok: false, erro: "Código inválido para hoje. Peça o código atualizado à gestão." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: COOKIE_GARCOM.nome, value: criarTokenGarcom(data), httpOnly: true,
    secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: COOKIE_GARCOM.duracao });
  return res;
}

