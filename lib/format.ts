// Datas ("AAAA-MM-DD", horário local) e dinheiro em reais.

const pad = (n: number) => String(n).padStart(2, "0");

export function toIso(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function hoje() {
  return toIso(new Date());
}

export function addDias(iso: string, n: number) {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

export function addMeses(iso: string, n: number) {
  const d = parseIso(iso);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ultimo));
  return toIso(d);
}

/** Dias de a até b (b − a). */
export function diffDias(a: string, b: string) {
  return Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86_400_000);
}

/** Segunda-feira da semana da data. */
export function inicioSemana(iso: string) {
  const d = parseIso(iso);
  const dow = (d.getDay() + 6) % 7;
  return addDias(iso, -dow);
}

export function mesDe(iso: string) {
  return iso.slice(0, 7);
}

export const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DIAS_LONGOS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** 30/11 */
export function fmtData(iso?: string | null) {
  if (!iso) return "—";
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/** 30/11/2026 */
export function fmtDataCompleta(iso?: string | null) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Sex, 4/12 */
export function fmtDiaSemana(iso: string) {
  const d = parseIso(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}

/** 2 de dezembro */
export function fmtDiaMes(iso: string) {
  const d = parseIso(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** Dezembro de 2026 (aceita "AAAA-MM") */
export function fmtMes(mes: string) {
  const [y, m] = mes.split("-").map(Number);
  const nome = MESES[m - 1];
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${y}`;
}

/** "hoje", "ontem", "há 9 dias" */
export function haQuanto(iso: string, ref = hoje()) {
  const n = diffDias(iso, ref);
  if (n <= 0) return "hoje";
  if (n === 1) return "ontem";
  return `há ${n} dias`;
}

const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const brlFmt2 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

/** R$ 14.200 ou R$ 12,50 */
export function brl(n: number) {
  const v = Math.round(n * 100) / 100;
  return (Number.isInteger(v) ? brlFmt : brlFmt2).format(v).replace(/ /g, " ");
}

export function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

/** Converte "1.234,56" ou "1234.56" em número. */
export function parseNum(s: string) {
  const t = s.trim().replace(/[^\d,.-]/g, "");
  if (!t) return 0;
  const norm = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(norm);
  return Number.isFinite(n) ? n : 0;
}

export function numStr(n: number) {
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function soDigitos(s: string) {
  return s.replace(/\D/g, "");
}

export function linkWhatsApp(telefone: string, texto = "") {
  let d = soDigitos(telefone);
  if (d && !d.startsWith("55")) d = `55${d}`;
  const q = texto ? `?text=${encodeURIComponent(texto)}` : "";
  return d ? `https://wa.me/${d}${q}` : `https://wa.me/${q}`;
}

export function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}
