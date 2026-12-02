"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import AbasGestao from "@/components/gestao/Abas";
import ComandasGestao from "@/components/gestao/Comandas";

type Status = "confirmada" | "cancelada" | "compareceu" | "nao_compareceu";
export type Reserva = {
  id: string; codigo: string; nome: string; cpf: string; telefone: string;
  adultos: number; criancas: number; idades_criancas: number[];
  observacoes: string | null; status: Status; criado_em: string;
};

const ROTULO: Record<Status, string> = {
  confirmada: "Confirmada", compareceu: "Compareceu",
  cancelada: "Cancelada", nao_compareceu: "Não compareceu",
};
const CONTA: Status[] = ["confirmada", "compareceu"];

function somarDia(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function dataLonga(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
function cpfMascarado(c: string) {
  return c.length === 11 ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : c;
}
function cpfCompleto(c: string) {
  return c.length === 11 ? `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}` : c;
}
function fone(t: string) {
  return t.length === 11 ? `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}` : t;
}
function linkWa(t: string) {
  return `https://wa.me/${t.length <= 11 ? "55" + t : t}`;
}
const plural = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;

export default function Painel({
  data, hoje, capacidade, aberto, aberturaEspecial, codigo, reservas, aba,
}: {
  data: string; hoje: string; capacidade: number; aberto: boolean; aberturaEspecial: boolean;
  codigo: string | null; reservas: Reserva[]; aba: string;
}) {
  const router = useRouter();
  const diaSemana = new Date(`${data}T12:00:00.000Z`).getUTCDay();
  const fimDeSemana = diaSemana === 0 || diaSemana === 6;
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todas" | Status>("todas");
  const [cap, setCap] = useState(String(capacidade));
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [vistos, setVistos] = useState<Set<string>>(new Set());

  useEffect(() => setCap(String(capacidade)), [capacidade]);

  // Atualiza sozinho a cada 30 segundos enquanto a aba está aberta
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30000);
    return () => clearInterval(t);
  }, [router]);

  const r = useMemo(() => {
    const ativas = reservas.filter((x) => CONTA.includes(x.status));
    const soma = (l: Reserva[], k: "adultos" | "criancas") => l.reduce((s, x) => s + x[k], 0);
    const adultos = soma(ativas, "adultos");
    const criancas = soma(ativas, "criancas");
    const pessoas = adultos + criancas;
    const chegaram = reservas.filter((x) => x.status === "compareceu");
    return {
      qtd: ativas.length, adultos, criancas, pessoas,
      restantes: Math.max(capacidade - pessoas, 0),
      pct: capacidade ? Math.min(100, Math.round((pessoas / capacidade) * 100)) : 100,
      chegaram: soma(chegaram, "adultos") + soma(chegaram, "criancas"),
    };
  }, [reservas, capacidade]);

  const lista = reservas.filter((x) => {
    if (filtro !== "todas" && x.status !== filtro) return false;
    const q = busca.trim().toLowerCase();
    return !q || x.nome.toLowerCase().includes(q) || x.codigo.toLowerCase().includes(q) || x.telefone.includes(q.replace(/\D/g, "") || "§");
  });

  async function chamar(url: string, method: string, body: object) {
    setErro("");
    setOcupado(true);
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok) {
        if (res.status === 401) return router.replace("/gestao/login");
        setErro(j.erro ?? "Não foi possível concluir.");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setErro("Sem conexão. Tente novamente.");
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const irPara = (d: string) => d && router.push(`/gestao?data=${d}${aba === "reservas" ? "&aba=reservas" : ""}`);
  const mudar = (id: string, status: Status) => chamar(`/api/gestao/reservas/${id}`, "PATCH", { status });

  if (["comandas", "mesas", "bebidas", "montagem"].includes(aba))
    return <ComandasGestao aba={aba as "comandas" | "mesas" | "bebidas" | "montagem"} reservas={reservas} data={data} />;

  return (
    <main className="g-main">
      <AbasGestao aba={aba} data={data} />
      <section className="g-data g-nao-imprimir">
        <div className="g-data-nav">
          <button className="g-btn g-btn-claro" onClick={() => irPara(somarDia(data, -1))} aria-label="Dia anterior">‹</button>
          <input type="date" value={data} onChange={(e) => irPara(e.target.value)} aria-label="Escolher data" />
          <button className="g-btn g-btn-claro" onClick={() => irPara(somarDia(data, 1))} aria-label="Próximo dia">›</button>
          {data !== hoje && <button className="g-btn g-btn-claro" onClick={() => irPara(hoje)}>Hoje</button>}
        </div>
        <h1>{aba === "reservas" ? "Reservas · " : "Resumo · "}{dataLonga(data)}</h1>
      </section>
      <h1 className="g-so-impressao">Reservas, {dataLonga(data)}</h1>

      {aba === "visao" && <>
      <section className="g-kpis" aria-label="Resumo do dia">
        <div className="g-kpi"><span>Reservas</span><strong>{r.qtd}</strong></div>
        <div className="g-kpi">
          <span>Pessoas esperadas</span><strong>{r.pessoas}</strong>
          <small>{plural(r.adultos, "adulto", "adultos")} e {plural(r.criancas, "criança", "crianças")}</small>
        </div>
        <div className="g-kpi">
          <span>Vagas restantes</span><strong>{r.restantes}</strong>
          <div className="g-barra" role="img" aria-label={`${r.pct}% da capacidade ocupada`}>
            <i style={{ width: `${r.pct}%` }} className={r.pct >= 90 ? "cheio" : ""} />
          </div>
          <small>{r.pessoas} de {capacidade} ocupadas</small>
        </div>
        <div className="g-kpi"><span>Já chegaram</span><strong>{r.chegaram}</strong><small>pessoas com reserva</small></div>
      </section>

      <section className="g-controles g-nao-imprimir">
        <div className="g-caixa">
          <h2>Capacidade do dia</h2>
          <div className="g-linha-form">
            <input type="number" min={0} value={cap} onChange={(e) => setCap(e.target.value)} aria-label="Capacidade" />
            <button className="g-btn g-btn-principal" disabled={ocupado || Number(cap) === capacidade}
              onClick={() => chamar("/api/gestao/dia", "POST", { data, capacidade: Number(cap) })}>Salvar</button>
          </div>
        </div>
        {!fimDeSemana ? (
          <div className="g-caixa">
            <h2>Feriado ou abertura especial</h2>
            <p className={aberturaEspecial && aberto ? "g-ok" : "g-alerta"}>
              {aberturaEspecial ? (aberto ? "Reservas liberadas para esta data." : "Abertura especial ativada, reservas fechadas.") : "Ative esta data para receber reservas em um feriado."}
            </p>
            <div className="g-acoes">
              {aberturaEspecial && <button className="g-btn g-btn-claro" disabled={ocupado}
                onClick={() => chamar("/api/gestao/dia", "POST", { data, reservas_abertas: !aberto })}>
                {aberto ? "Fechar reservas" : "Reabrir reservas"}
              </button>}
              <button className={aberturaEspecial ? "g-btn g-btn-claro" : "g-btn g-btn-principal"} disabled={ocupado}
                onClick={() => chamar("/api/gestao/dia", "POST", aberturaEspecial ? { data, abertura_especial: false } : { data, abertura_especial: true, reservas_abertas: true })}>
                {aberturaEspecial ? "Desativar abertura especial" : "Ativar feriado"}
              </button>
            </div>
          </div>
        ) : (
          <div className="g-caixa">
            <h2>Reservas online</h2>
            <p className={aberto ? "g-ok" : "g-alerta"}>{aberto ? "Abertas para esta data" : "Fechadas para esta data"}</p>
            <button className="g-btn g-btn-claro" disabled={ocupado}
              onClick={() => chamar("/api/gestao/dia", "POST", { data, reservas_abertas: !aberto })}>
              {aberto ? "Fechar reservas" : "Reabrir reservas"}
            </button>
          </div>
        )}
        <div className="g-caixa">
          <h2>Código dos garçons</h2>
          <p className="g-codigo">{codigo ?? "----"}</p>
          <button className="g-btn g-btn-claro" disabled={ocupado}
            onClick={() => chamar("/api/gestao/codigo", "POST", { data })}>
            {codigo ? "Gerar novo código" : "Gerar código do dia"}
          </button>
        </div>
      </section>
      </>}

      {erro && <p className="g-erro" role="alert">{erro}</p>}

      {aba === "reservas" && <>
      <section className="g-lista">
        <div className="g-lista-topo g-nao-imprimir">
          <h2>Reservas do dia</h2>
          <input type="search" placeholder="Buscar por nome, código ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} aria-label="Filtrar por status">
            <option value="todas">Todas</option>
            {(Object.keys(ROTULO) as Status[]).map((s) => <option key={s} value={s}>{ROTULO[s]}</option>)}
          </select>
          <button className="g-btn g-btn-claro" onClick={() => window.print()}>Imprimir lista</button>
        </div>

        {lista.length === 0 && (
          <p className="g-vazio">{reservas.length === 0 ? "Nenhuma reserva para esta data ainda." : "Nenhuma reserva encontrada com esse filtro."}</p>
        )}

        {lista.map((x) => (
          <article key={x.id} className={`g-reserva st-${x.status}`}>
            <div className="g-reserva-topo">
              <div>
                <h3>{x.nome}</h3>
                <p className="g-meta">
                  Código <b>{x.codigo}</b>, <a href={linkWa(x.telefone)} target="_blank" rel="noreferrer">{fone(x.telefone)}</a>
                </p>
              </div>
              <span className={`g-selo st-${x.status}`}>{ROTULO[x.status]}</span>
            </div>
            <p className="g-pessoas">
              {plural(x.adultos + x.criancas, "pessoa", "pessoas")}
              <span> ({plural(x.adultos, "adulto", "adultos")}{x.criancas > 0 && `, ${plural(x.criancas, "criança", "crianças")}: ${x.idades_criancas.map((i) => (i === 0 ? "menos de 1 ano" : `${i} ${i === 1 ? "ano" : "anos"}`)).join(", ")}`})</span>
            </p>
            {x.observacoes && <p className="g-obs">{x.observacoes}</p>}
            <p className="g-meta">
              CPF {vistos.has(x.id) ? cpfCompleto(x.cpf) : cpfMascarado(x.cpf)}{" "}
              <button className="g-link g-nao-imprimir" onClick={() => setVistos((s) => { const n = new Set(s); n.has(x.id) ? n.delete(x.id) : n.add(x.id); return n; })}>
                {vistos.has(x.id) ? "ocultar" : "mostrar"}
              </button>
            </p>
            <div className="g-acoes g-nao-imprimir">
              {x.status === "confirmada" && (
                <>
                  <button className="g-btn g-btn-principal" disabled={ocupado} onClick={() => mudar(x.id, "compareceu")}>Chegou</button>
                  <button className="g-btn g-btn-claro" disabled={ocupado} onClick={() => mudar(x.id, "nao_compareceu")}>Não veio</button>
                  <button className="g-btn g-btn-perigo" disabled={ocupado}
                    onClick={() => confirm(`Cancelar a reserva de ${x.nome}?`) && mudar(x.id, "cancelada")}>Cancelar</button>
                </>
              )}
              {x.status === "compareceu" && (
                <button className="g-btn g-btn-claro" disabled={ocupado} onClick={() => mudar(x.id, "confirmada")}>Desfazer chegada</button>
              )}
              {(x.status === "cancelada" || x.status === "nao_compareceu") && (
                <button className="g-btn g-btn-claro" disabled={ocupado} onClick={() => mudar(x.id, "confirmada")}>Reativar</button>
              )}
            </div>
          </article>
        ))}
      </section>
      </>}
    </main>
  );
}

