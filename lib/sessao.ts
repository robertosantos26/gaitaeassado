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

export function criarTokenGarcom(data: string) {
  const exp = String(Math.floor(Date.now() / 1000) + COOKIE_GARCOM.duracao);
  const valor = `${data}.${exp}`;
  return `${valor}.${assinarGarcom(valor)}`;
}

export function tokenGarcomValido(token?: string) {
  try {
    if (!token) return false;
    const [data, exp, sig] = token.split(".");
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !exp || !sig) return false;
    const a = Buffer.from(sig);
    const b = Buffer.from(assinarGarcom(`${data}.${exp}`));
    return a.length === b.length && timingSafeEqual(a, b) && Number(exp) > Date.now() / 1000 && data === hojeSP();
  } catch {
    return false;
  }
}

export function garcomLogado() {
  return tokenGarcomValido(cookies().get(COOKIE_GARCOM.nome)?.value);
}

// Comparação de texto sem vazar informação pelo tempo de resposta
export function iguais(a: string, b: string) {
  const h = (v: string) => createHmac("sha256", "cmp").update(v).digest();
  return timingSafeEqual(h(a), h(b));
}

export function hojeSP() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

