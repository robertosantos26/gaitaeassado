const abas = [
  { id: "reservas", nome: "Gestão", href: "/gestao" },
  { id: "comandas", nome: "Comandas e caixa", href: "/gestao?aba=comandas" },
  { id: "mesas", nome: "Mesas", href: "/gestao?aba=mesas" },
  { id: "bebidas", nome: "Bebidas", href: "/gestao?aba=bebidas" },
] as const;

export default function AbasGestao({ aba }: { aba: string }) {
  return <nav className="g-abas-navegacao g-nao-imprimir" aria-label="Seções da gestão">
    {abas.map((item) => <a key={item.id} href={item.href} className={aba === item.id ? "ativa" : ""} aria-current={aba === item.id ? "page" : undefined}>{item.nome}</a>)}
  </nav>;
}

