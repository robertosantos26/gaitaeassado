import { hojeSP } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";
import Painel, { type Reserva } from "@/components/gestao/Painel";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { data?: string } }) {
  const hoje = hojeSP();
  const data = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.data ?? "") ? (searchParams.data as string) : hoje;

  const db = supabaseServidor();
  const [cfg, res] = await Promise.all([
    db.from("configuracao_dia").select("*").eq("data", data).maybeSingle(),
    db.from("reservas").select("*").eq("data", data).order("criado_em", { ascending: true }),
  ]);

  return (
    <Painel
      data={data}
      hoje={hoje}
      capacidade={cfg.data?.capacidade ?? 200}
      aberto={cfg.data?.reservas_abertas ?? true}
      codigo={cfg.data?.codigo_garcom ?? null}
      reservas={(res.data ?? []) as Reserva[]}
    />
  );
}
