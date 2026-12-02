import { NextRequest, NextResponse } from "next/server";
import { logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  return NextResponse.json({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null });
}

export async function POST(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const subscription = await req.json().catch(() => null);
  const endpoint = typeof subscription?.endpoint === "string" ? subscription.endpoint : "";
  if (!endpoint.startsWith("https://") || !subscription?.keys?.p256dh || !subscription?.keys?.auth)
    return NextResponse.json({ erro: "Inscrição de notificações inválida." }, { status: 400 });

  const { error } = await supabaseServidor()
    .from("gestao_push_subscriptions")
    .upsert({ endpoint, subscription }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ erro: "Não foi possível salvar o dispositivo. Confira se a migração de notificações foi aplicada no Supabase." }, { status: 503 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!logado()) return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const endpoint = typeof body.endpoint === "string" ? body.endpoint : "";
  if (!endpoint.startsWith("https://")) return NextResponse.json({ erro: "Dispositivo inválido." }, { status: 400 });

  const { error } = await supabaseServidor().from("gestao_push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) return NextResponse.json({ erro: "Não foi possível remover o dispositivo." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

