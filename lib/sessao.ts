import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = { nome: "gestao_sessao", duracao: 60 * 60 * 12 }; // 12 horas
export const COOKIE_GARCOM = { nome: "garcom_sessao", duracao: 60 * 60 * 12 };

function segredo() {
  const s = process.env.GESTAO_SEGREDO;
  if (!s || s.length < 16) throw new Error("GESTAO_SEGREDO ausente ou curto demais.");
  return s;
}
const assinar = (v: string) => createHmac("sha256", segredo()).update(v).digest("hex");

export function criarToken() {
  const exp = String(Math.floor(Date.now() / 1000) + COOKIE.duracao);
  return `${exp}.${assinar(exp)}`;
}

export function tokenValido(t?: string) {
  try {
    if (!t) return false;
    const [exp, sig] = t.split(".");
    if (!exp || !sig) return false;
    const a = Buffer.from(sig);
    const b = Buffer.from(assinar(exp));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
    return Number(exp) > Date.now() / 1000;
  } catch {
    return false;
  }
}

export function logado() {
  return tokenValido(cookies().get(COOKIE.nome)?.value);
}

function assinarGarcom(valor: string) {
  return createHmac("sha256", segredo()).update(`garcom:${valor}`).digest("hex");
}

// O nome do garçom vai dentro do cookie assinado (base64url, sem pontos), então não dá para forjar pelo navegador.
export function limparNomeGarcom(bruto: unknown) {
  const nome = String(bruto ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  if (nome.length < 2 || !/^[\p{L}][\p{L} .'-]*$/u.test(nome)) return "";
  return nome.split(" ").map((p) => p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1).toLocaleLowerCase("pt-BR")).join(" ");
}

export function criarTokenGarcom(data: string, nome: string) {
  const exp = String(Math.floor(Date.now() / 1000) + COOKIE_GARCOM.duracao);
  const valor = `${data}.${exp}.${Buffer.from(nome, "utf8").toString("base64url")}`;
  return `${valor}.${assinarGarcom(valor)}`;
}

export function sessaoGarcom(token?: string): { nome: string } | null {
  try {
    if (!token) return null;
    const partes = token.split(".");
    if (partes.length !== 4) return null; // cookies antigos (sem nome) deixam de valer
    const [data, exp, n, sig] = partes;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !exp || !n || !sig) return null;
    const a = Buffer.from(sig);
    const b = Buffer.from(assinarGarcom(`${data}.${exp}.${n}`));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    if (!(Number(exp) > Date.now() / 1000) || data !== hojeSP()) return null;
    const nome = Buffer.from(n, "base64url").toString("utf8");
    return nome ? { nome } : null;
  } catch {
    return null;
  }
}

export function garcomAtual() {
  return sessaoGarcom(cookies().get(COOKIE_GARCOM.nome)?.value);
}

export function garcomLogado() {
  return garcomAtual() !== null;
}

// Comparação de texto sem vazar informação pelo tempo de resposta
export function iguais(a: string, b: string) {
  const h = (v: string) => createHmac("sha256", "cmp").update(v).digest();
  return timingSafeEqual(h(a), h(b));
}

export function hojeSP() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

