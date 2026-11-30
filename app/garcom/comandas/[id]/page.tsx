import { notFound, redirect } from "next/navigation";
import { garcomLogado } from "@/lib/sessao";
import { supabaseServidor } from "@/lib/supabase";
import ComandaPainel from "@/components/garcom/ComandaPainel";

export const dynamic = "force-dynamic";

export default async function ComandaPage({ params }: { params: { id: string } }) {
  if (!garcomLogado()) redirect("/garcom/login");
  const db = supabaseServidor();
  const { data: comanda, error } = await db.from("comandas").select("id,numero,mesa_numero,adultos,criancas,status,criada_em").eq("id", params.id).maybeSingle();
  if (error || !comanda) notFound();
  const { data: lotes } = await db.from("comanda_lotes").select("id").eq("comanda_id", params.id);
  const lotIds = (lotes ?? []).map((x) => x.id);
  const [itens, produtos] = await Promise.all([
    lotIds.length ? db.from("comanda_itens").select("id,nome_produto,preco_unit_centavos,quantidade,status,criado_em").in("lote_id", lotIds).order("criado_em") : Promise.resolve({ data: [], error: null }),
    db.from("produtos_bebidas").select("id,nome,categoria,preco_centavos,ordem").eq("ativo", true).gt("preco_centavos", 0).order("ordem").order("nome"),
  ]);
  if (itens.error || produtos.error) return <main className="g-main"><p className="g-erro">Não foi possível carregar os itens. Confira a migração das comandas.</p></main>;
  return <ComandaPainel comanda={comanda} itens={itens.data ?? []} produtos={produtos.data ?? []} />;
}

