import { NextRequest, NextResponse } from "next/server";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const data = req.nextUrl.searchParams.get("data") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return NextResponse.json({ erro: "data_invalida" }, { status: 400 });
  }
  try {
    const { data: r, error } = await supabaseServidor().rpc("vagas_do_dia", { p_data: data });
    if (error) throw error;
    return NextResponse.json(r);
  } catch {
    return NextResponse.json({ erro: "indisponivel" }, { status: 500 });
  }
}
