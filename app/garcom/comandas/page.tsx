import { redirect } from "next/navigation";
import { garcomLogado } from "@/lib/sessao";
import ComandasPainel from "@/components/garcom/ComandasPainel";

export const dynamic = "force-dynamic";

export default function ComandasPage() {
  if (!garcomLogado()) redirect("/garcom/login");
  return <ComandasPainel />;
}

