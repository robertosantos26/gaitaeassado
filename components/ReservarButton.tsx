"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { cpfValido, formatarCpf, soDigitos } from "@/lib/cpf";
import { site } from "@/lib/site";

type Vagas = { restantes: number; aberto: boolean; motivo?: "dia_sem_atendimento" | "fechado" } | null;
type Sucesso = { codigo: string; resumo: string };

// A partir deste total de pessoas, a reserva é feita pelo WhatsApp.
const GRUPO_WHATSAPP = 15;

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z" />
    </svg>
  );
}

function hojeISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function brData(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}
function formatarTel(v: string) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export default function ReservarButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [tel, setTel] = useState("");
  const [data, setData] = useState("");
  const [adultos, setAdultos] = useState(2);
  const [criancas, setCriancas] = useState(0);
  const [idades, setIdades] = useState<string[]>([]);
  const [obs, setObs] = useState("");
  const [lgpd, setLgpd] = useState(false);
  const [isca, setIsca] = useState("");
  const [vagas, setVagas] = useState<Vagas>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState<Sucesso | null>(null);

  const total = adultos + criancas;
  const grupoGrande = total >= GRUPO_WHATSAPP;
  const diaFechado = !!data && !!vagas && (!vagas.aberto || vagas.restantes <= 0);
  const avisoDiaFechado = vagas?.motivo === "dia_sem_atendimento"
    ? "O Gaita e Assado abre aos sábados, domingos e feriados com abertura especial. Escolha uma data disponível."
    : "Não há mais reservas para esse dia.";
  const semVagasParaGrupo = !!vagas && vagas.aberto && vagas.restantes > 0 && vagas.restantes < total;
  const min = useMemo(hojeISO, []);

  useEffect(() => {
    if (!aberto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", fechar);
    };
  }, [aberto]);

  useEffect(() => {
    if (!data) return setVagas(null);
    let vivo = true;
    fetch(`/api/vagas?data=${data}`)
      .then((r) => r.json())
      .then((v) => vivo && setVagas(v.erro ? null : v))
      .catch(() => vivo && setVagas(null));
    return () => {
      vivo = false;
    };
  }, [data]);

  function mudarCriancas(n: number) {
    const novo = Math.max(0, Math.min(15, n));
    setCriancas(novo);
    setIdades((a) => Array.from({ length: novo }, (_, i) => a[i] ?? ""));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (!cpfValido(cpf)) return setErro("CPF inválido. Confira os números.");
    if (soDigitos(tel).length < 10) return setErro("Informe seu WhatsApp com DDD.");
    if (!data) return setErro("Escolha a data da reserva.");
    if (idades.some((i) => i === "")) return setErro("Informe a idade de cada criança.");
    if (total > site.maxPorReserva)
      return setErro(`Para mais de ${site.maxPorReserva} pessoas, fale conosco pelo WhatsApp.`);
    if (diaFechado) return setErro(avisoDiaFechado);
    if (semVagasParaGrupo)
      return setErro("Não há reservas suficientes para essa quantidade de pessoas nesse dia. Escolha outra data ou fale conosco pelo WhatsApp.");
    if (!lgpd) return setErro("Autorize o uso dos dados para concluir a reserva.");

    setEnviando(true);
    try {
      const r = await fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome, cpf, telefone: tel, data, adultos, criancas,
          idades: idades.map(Number), observacoes: obs, site: isca,
        }),
      });
      const j = await r.json();
      if (!j.ok) {
        setErro(j.erro ?? "Não foi possível reservar.");
        if (typeof j.restantes === "number") setVagas({ restantes: j.restantes, aberto: true });
        return;
      }
      setOk({
        codigo: j.codigo,
        resumo: `${total} ${total === 1 ? "pessoa" : "pessoas"} em ${brData(data)}`,
      });
    } catch {
      setErro("Sem conexão. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  function reservarPeloWhatsApp() {
    setErro("");
    if (nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (!data) return setErro("Escolha a data da reserva.");
    if (idades.some((i) => i === "")) return setErro("Informe a idade de cada criança.");
    if (diaFechado) return setErro("Não há mais reservas para esse dia.");
    const numero = process.env.NEXT_PUBLIC_WHATSAPP || site.telefoneLink.replace(/\D/g, "");
    const linhas = [
      `Olá! Quero fazer uma reserva no ${site.nome} para um grupo.`,
      `Nome: ${nome.trim()}`,
      `Data: ${brData(data)}`,
      `Pessoas: ${total} (${adultos} ${adultos === 1 ? "adulto" : "adultos"}${criancas ? ` e ${criancas} ${criancas === 1 ? "criança" : "crianças"}, idades: ${idades.join(", ")}` : ""})`,
      obs.trim() ? `Observações: ${obs.trim()}` : "",
    ].filter(Boolean);
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(linhas.join("\n"))}`, "_blank", "noopener");
  }

  function fechar() {
    setAberto(false);
    if (ok) {
      setOk(null);
      setNome(""); setCpf(""); setTel(""); setData(""); setObs("");
      setAdultos(2); mudarCriancas(0); setLgpd(false);
    }
  }

  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const linkWa =
    ok && wa
      ? `https://wa.me/${wa}?text=${encodeURIComponent(
          `Olá! Fiz a reserva ${ok.codigo} no Gaita e Assado para ${ok.resumo}. Em nome de ${nome}.`
        )}`
      : null;

  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)}>
        {children}
      </button>

      {aberto && createPortal(
        <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="t-reserva">
            <button className="modal-x" onClick={fechar} aria-label="Fechar">×</button>

            {ok ? (
              <div className="ok">
                <h2 id="t-reserva">Reserva confirmada</h2>
                <p className="ok-resumo">{ok.resumo}</p>
                <p className="ok-cod">
                  Seu código <strong>{ok.codigo}</strong>
                </p>
                <p className="ok-aviso">
                  Apresente o código na recepção. Guarde esta confirmação no seu WhatsApp para
                  não perder.
                </p>
                {linkWa && (
                  <a className="btn btn-brasa" href={linkWa} target="_blank" rel="noreferrer">
                    Salvar confirmação no WhatsApp
                  </a>
                )}
                <button className="btn btn-contorno" onClick={fechar}>Concluir</button>
              </div>
            ) : (
              <form onSubmit={enviar} noValidate>
                <h2 id="t-reserva">Faça sua reserva</h2>
                <p className="modal-sub">Leva menos de um minuto.</p>

                <label>Nome completo
                  <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
                </label>

                {!grupoGrande && (
                <div className="linha">
                  <label>CPF
                    <input inputMode="numeric" value={cpf} placeholder="000.000.000-00"
                      onChange={(e) => setCpf(formatarCpf(e.target.value))} />
                  </label>
                  <label>WhatsApp
                    <input inputMode="tel" value={tel} placeholder="(54) 99999-9999"
                      onChange={(e) => setTel(formatarTel(e.target.value))} autoComplete="tel" />
                  </label>
                </div>
                )}

                <label>Data desejada
                  <input type="date" min={min} value={data} onChange={(e) => setData(e.target.value)} />
                </label>
                {diaFechado && <p className="vagas vagas-fim">{avisoDiaFechado}</p>}
                {!diaFechado && semVagasParaGrupo && (
                  <p className="vagas vagas-fim">Não há reservas suficientes para essa quantidade de pessoas nesse dia.</p>
                )}

                <div className="linha">
                  <Contador rotulo="Adultos" valor={adultos} min={1} max={site.maxPorReserva}
                    onChange={setAdultos} />
                  <Contador rotulo="Crianças" valor={criancas} min={0} max={15}
                    onChange={mudarCriancas} />
                </div>

                {criancas > 0 && (
                  <fieldset className="idades">
                    <legend>Idade de cada criança</legend>
                    {idades.map((v, i) => (
                      <select key={i} value={v} aria-label={`Idade da criança ${i + 1}`}
                        onChange={(e) =>
                          setIdades((a) => a.map((x, j) => (j === i ? e.target.value : x)))
                        }>
                        <option value="">Criança {i + 1}</option>
                        {Array.from({ length: 18 }, (_, n) => (
                          <option key={n} value={n}>{n === 0 ? "Menos de 1 ano" : n === 1 ? "1 ano" : `${n} anos`}</option>
                        ))}
                      </select>
                    ))}
                  </fieldset>
                )}

                <label>Observações
                  <textarea rows={3} maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)}
                    placeholder="Aniversário, cadeirinha, restrição alimentar..." />
                </label>

                {/* Campo-isca anti-robô */}
                <input className="isca" tabIndex={-1} autoComplete="off" aria-hidden="true"
                  value={isca} onChange={(e) => setIsca(e.target.value)} />

                {grupoGrande ? (
                  <p className="aviso-grupo">
                    Para grupos a partir de {GRUPO_WHATSAPP} pessoas, a reserva é feita pelo nosso WhatsApp.
                  </p>
                ) : (
                  <label className="check">
                    <input type="checkbox" checked={lgpd} onChange={(e) => setLgpd(e.target.checked)} />
                    <span>Autorizo o uso do meu CPF e telefone apenas para gerenciar esta reserva.</span>
                  </label>
                )}

                {erro && <p className="erro" role="alert">{erro}</p>}

                {grupoGrande ? (
                  <button type="button" className="btn btn-whats btn-cheio" onClick={reservarPeloWhatsApp} disabled={diaFechado}>
                    <IconeWhatsApp />
                    Fazer reserva pelo WhatsApp
                  </button>
                ) : (
                  <button className="btn btn-brasa btn-cheio" disabled={enviando || diaFechado}>
                    {enviando ? "Enviando reserva..." : `Fazer reserva para ${total} ${total === 1 ? "pessoa" : "pessoas"}`}
                  </button>
                )}
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

function Contador({ rotulo, valor, min, max, onChange }: {
  rotulo: string; valor: number; min: number; max: number; onChange: (n: number) => void;
}) {
  return (
    <div className="contador">
      <span>{rotulo}</span>
      <div>
        <button type="button" aria-label={`Menos ${rotulo.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, valor - 1))} disabled={valor <= min}>−</button>
        <output>{valor}</output>
        <button type="button" aria-label={`Mais ${rotulo.toLowerCase()}`}
          onClick={() => onChange(Math.min(max, valor + 1))} disabled={valor >= max}>+</button>
      </div>
    </div>
  );
}
