import { NextRequest, NextResponse } from "next/server";
import { supabaseServidor } from "@/lib/supabase";
import { avisarDono } from "@/lib/notificar";
import { cpfValido, soDigitos } from "@/lib/cpf";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

const MENSAGENS: Record<string, string> = {
  sem_vagas: "Não há vagas suficientes para essa data. Escolha outro dia ou menos pessoas.",
  fechado: "As reservas para essa data estão encerradas.",
  data_passada: "Escolha uma data a partir de hoje.",
  cpf_duplicado: "Já existe uma reserva com esse CPF nessa data.",
  dia_sem_atendimento: "O Gaita e Assado abre aos sábados, domingos e feriados com abertura especial. Escolha uma data disponível.",
};

function formatarData(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export async function POST(req: NextRequest) {
  let b: any;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ erro: "Requisição inválida." }, { status: 400 });
  }

  // Campo-isca: robôs preenchem, pessoas não veem. Responde "ok" sem gravar.
  if (b.site) return NextResponse.json({ ok: true, codigo: "------" });

  const nome = String(b.nome ?? "").trim();
  const cpf = soDigitos(String(b.cpf ?? ""));
  const telefone = soDigitos(String(b.telefone ?? ""));
  const data = String(b.data ?? "");
  const adultos = Number(b.adultos);
  const criancas = Number(b.criancas ?? 0);
  const idades: number[] = Array.isArray(b.idades) ? b.idades.map(Number) : [];
  const obs = String(b.observacoes ?? "").slice(0, 500);

  if (nome.length < 3) return erro("Informe seu nome completo.");
  if (!cpfValido(cpf)) return erro("CPF inválido.");
  if (telefone.length < 10 || telefone.length > 13) return erro("Informe um WhatsApp com DDD.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return erro("Escolha a data da reserva.");
  if (!Number.isInteger(adultos) || adultos < 1) return erro("Informe ao menos 1 adulto.");
  if (!Number.isInteger(criancas) || criancas < 0) return erro("Número de crianças inválido.");
  if (adultos + criancas > site.maxPorReserva)
    return erro(`Para mais de ${site.maxPorReserva} pessoas, fale conosco pelo WhatsApp.`);
  if (idades.length !== criancas || idades.some((i) => !Number.isInteger(i) || i < 0 || i > 17))
    return erro("Informe a idade de cada criança.");

  try {
    const db = supabaseServidor();
    const consultaConfiguracao = await db
      .from("configuracao_dia")
      .select("abertura_especial,reservas_abertas")
      .eq("data", data)
      .maybeSingle();
    let configuracao: { abertura_especial?: boolean | null; reservas_abertas?: boolean | null } | null =
      consultaConfiguracao.data as { abertura_especial?: boolean | null; reservas_abertas?: boolean | null } | null;
    let erroConfiguracao = consultaConfiguracao.error;
    if (erroConfiguracao && /abertura_especial|schema cache/i.test(erroConfiguracao.message ?? "")) {
      const fallback = await db.from("configuracao_dia").select("reservas_abertas").eq("data", data).maybeSingle();
      configuracao = fallback.data as typeof configuracao;
      erroConfiguracao = fallback.error;
    }
    if (erroConfiguracao) throw erroConfiguracao;

    const diaSemana = new Date(`${data}T12:00:00.000Z`).getUTCDay();
    const fimDeSemana = diaSemana === 0 || diaSemana === 6;
    if (!fimDeSemana && configuracao?.abertura_especial !== true)
      return erro(MENSAGENS.dia_sem_atendimento, 409);
    if (configuracao?.reservas_abertas === false)
      return erro(MENSAGENS.fechado, 409);

    const { data: r, error } = await db.rpc("criar_reserva", {
      p_data: data,
      p_nome: nome,
      p_cpf: cpf,
      p_telefone: telefone,
      p_adultos: adultos,
      p_criancas: criancas,
      p_idades: idades,
      p_obs: obs,
    });
    if (error) throw error;
    if (!r.ok) return erro(MENSAGENS[r.erro] ?? "Não foi possível reservar.", 409, r.restantes);

    const total = adultos + criancas;
    await avisarDono(
      `Nova reserva ${r.codigo}\n${total} pessoas (${adultos} adultos, ${criancas} crianças) para ${formatarData(data)}\n` +
        `${nome} · ${telefone}\nVagas restantes no dia: ${r.restantes}` +
        (obs ? `\nObs.: ${obs}` : "")
    );
    return NextResponse.json({ ok: true, codigo: r.codigo, restantes: r.restantes });
  } catch {
    return erro("Serviço indisponível. Tente novamente em instantes.", 500);
  }
}

function erro(msg: string, status = 400, restantes?: number) {
  return NextResponse.json({ ok: false, erro: msg, restantes }, { status });
}
