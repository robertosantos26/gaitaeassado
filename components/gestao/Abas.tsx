const abas = [
  { id: "visao", nome: "Gestão" },
  { id: "reservas", nome: "Reservas do dia" },
  { id: "comandas", nome: "Comandas e caixa" },
  { id: "mesas", nome: "Mesas" },
  { id: "bebidas", nome: "Bebidas" },
  { id: "montagem", nome: "Reservas por tamanho" },
] as const;

export default function AbasGestao({ aba, data }: { aba: string; data: string }) {
  return <nav className="g-abas-navegacao g-nao-imprimir" aria-label="Seções da gestão">
    {abas.map((item) => {
      const href = item.id === "visao" ? `/gestao?data=${data}` : `/gestao?aba=${item.id}&data=${data}`;
      return <a key={item.id} href={href} className={aba === item.id ? "ativa" : ""} aria-current={aba === item.id ? "page" : undefined}>{item.nome}</a>;
    })}
  </nav>;
}

