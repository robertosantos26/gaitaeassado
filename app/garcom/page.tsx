import { redirect } from "next/navigation";
import { garcomAtual, hojeSP } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";
import PainelGarcom from "@/components/garcom/Painel";

export const dynamic = "force-dynamic";

export default async function GarcomPage() {
  const garcom = garcomAtual();
  if (!garcom) redirect("/garcom/login");
  const data = hojeSP();
  const { data: reservas, error } = await supabaseServidor().from("reservas")
    .select("id,codigo,nome,telefone,adultos,criancas,idades_criancas,observacoes,status")
    .eq("data", data).in("status", ["confirmada", "compareceu"]).order("criado_em", { ascending: true });
  if (error) return <main className="g-main"><p className="g-erro">Não foi possível carregar as reservas. Confira a conexão com o banco de dados.</p></main>;
  return <PainelGarcom data={data} nome={garcom.nome} reservas={reservas ?? []} />;
}

