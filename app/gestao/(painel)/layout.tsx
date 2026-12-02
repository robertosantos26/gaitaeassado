import { redirect } from "next/navigation";
import Image from "next/image";
import { logado } from "@/lib/sessao";
import Sair from "@/components/gestao/Sair";
import NotificacoesGestao from "@/components/gestao/Notificacoes";

export const dynamic = "force-dynamic";

export default function Painel({ children }: { children: React.ReactNode }) {
  if (!logado()) redirect("/gestao/login");
  return (
    <>
      <header className="g-topo">
        <div className="g-marca">
          <Image src="/images/logo.jpg" alt="" width={36} height={36} />
          <strong>Gestão</strong>
        </div>
        <div className="g-topo-acoes">
          <NotificacoesGestao />
          <Sair />
        </div>
      </header>
      {children}
    </>
  );
}


