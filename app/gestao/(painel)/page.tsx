import { redirect } from "next/navigation";
import { hojeSP, logado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";
import Painel, { type Reserva } from "@/components/gestao/Painel";

export const dynamic = "force-dynamic";

function Aviso({ texto }: { texto: string }) {
  return (
    <main className="g-main">
      <p className="g-erro" role="alert">{texto}</p>
    </main>
  );
}

export default async function Page({ searchParams }: { searchParams: { data?: string; aba?: string } }) {
  // O layout também checa, mas layout e página rodam ao mesmo tempo: a página se protege sozinha.
  if (!logado()) redirect("/gestao/login");

  const hoje = hojeSP();
  const data = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.data ?? "") ? (searchParams.data as string) : hoje;
  const abas = ["reservas", "comandas", "mesas", "bebidas", "montagem"];
  const aba = abas.includes(searchParams.aba ?? "") ? searchParams.aba! : "visao";

  let cfg, res;
  try {
    const db = supabaseServidor();
    [cfg, res] = await Promise.all([
      db.from("configuracao_dia").select("*").eq("data", data).maybeSingle(),
      db.from("reservas").select("*").eq("data", data).order("criado_em", { ascending: true }),
    ]);
  } catch {
    return <Aviso texto="Não foi possível conectar ao banco. Confira as variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel e faça um novo deploy." />;
  }
  if (cfg.error || res.error) {
    return <Aviso texto="O banco respondeu com erro. Confira se o arquivo supabase/schema.sql foi executado por completo no SQL Editor do Supabase." />;
  }

  return (
    <Painel
      data={data}
      hoje={hoje}
      capacidade={cfg.data?.capacidade ?? 200}
      aberto={cfg.data?.reservas_abertas ?? true}
      aberturaEspecial={cfg.data?.abertura_especial ?? false}
      codigo={cfg.data?.codigo_garcom ?? null}
      reservas={(res.data ?? []) as Reserva[]}
      aba={aba}
    />
  );
}

