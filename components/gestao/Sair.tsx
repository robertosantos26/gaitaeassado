"use client";

import { useRouter } from "next/navigation";

export default function Sair() {
  const router = useRouter();
  return (
    <button
      className="g-btn g-btn-claro"
      onClick={async () => {
        await fetch("/api/gestao/logout", { method: "POST" });
        router.replace("/gestao/login");
        router.refresh();
      }}
    >
      Sair
    </button>
  );
}
