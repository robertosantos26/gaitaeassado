import { NextRequest, NextResponse } from "next/server";
import { supabaseServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const data = req.nextUrl.searchParams.get("data") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return NextResponse.json({ erro: "data_invalida" }, { status: 400 });
  }
  try {
    const db = supabaseServidor();
    const [{ data: r, error }, { data: configuracao, error: erroConfiguracao }] = await Promise.all([
      db.rpc("vagas_do_dia", { p_data: data }),
      db.from("configuracao_dia").select("abertura_especial,reservas_abertas").eq("data", data).maybeSingle(),
    ]);
    if (error) throw error;
    if (erroConfiguracao) throw erroConfiguracao;

    const diaSemana = new Date(`${data}T12:00:00.000Z`).getUTCDay();
    const fimDeSemana = diaSemana === 0 || diaSemana === 6;
    const diaEspecial = configuracao?.abertura_especial === true;
    const reservasAbertas = configuracao?.reservas_abertas !== false;
    const diaPermitido = fimDeSemana || diaEspecial;
    const resposta = Array.isArray(r) ? r[0] : r;
    return NextResponse.json({
      ...resposta,
      aberto: diaPermitido && reservasAbertas && resposta?.aberto !== false,
      motivo: !diaPermitido ? "dia_sem_atendimento" : !reservasAbertas ? "fechado" : undefined,
    });
  } catch {
    return NextResponse.json({ erro: "indisponivel" }, { status: 500 });
  }
}
