import { NextResponse } from "next/server";
import { COOKIE } from "@/lib/sessao";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: COOKIE.nome, value: "", path: "/", maxAge: 0 });
  return res;
}
