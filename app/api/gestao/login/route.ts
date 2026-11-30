import { NextRequest, NextResponse } from "next/server";
import { COOKIE, criarToken, iguais } from "@/lib/sessao";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const usuario = String(b.usuario ?? "");
  const senha = String(b.senha ?? "");
  const okU = iguais(usuario, process.env.GESTAO_USUARIO ?? "\u0000");
  const okS = iguais(senha, process.env.GESTAO_SENHA ?? "\u0000");

  if (!(okU && okS)) {
    await new Promise((r) => setTimeout(r, 900)); // freia tentativa em massa
    return NextResponse.json({ ok: false, erro: "Usuário ou senha incorretos." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: COOKIE.nome, value: criarToken(), httpOnly: true,
    secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: COOKIE.duracao,
  });
  return res;
}
