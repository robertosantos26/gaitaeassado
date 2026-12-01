"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import ReservarButton from "./ReservarButton";
import { site } from "@/lib/site";

export default function Cabecalho() {
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    const on = () => setRolou(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`topo ${rolou ? "topo-solido" : ""}`}>
      <a href="#inicio" className="marca" aria-label={site.nome}>
        <Image src="/images/logo-horizontal.webp" alt={site.nome} width={774} height={470} priority />
      </a>
      <nav aria-label="Seções">
        <a href="#historia">A casa</a>
        <a href="#musica">Música ao vivo</a>
        <a href="#funciona">Como funciona</a>
        <a href="#visite">Visite</a>
      </nav>
      <ReservarButton className="btn btn-brasa btn-pequeno">Faça sua reserva</ReservarButton>
    </header>
  );
}

