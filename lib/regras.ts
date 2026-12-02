// Regras de negócio derivadas dos dados (não ficam gravadas, são calculadas).

import type { Compra, Config, DB, Material, Orcamento, Parcela, Pedido, SituacaoOrcamento, Tone } from "./types";
import { addDias, diffDias, hoje } from "./format";

/* ---------- Orçamentos ---------- */

export function custoOrcamento(o: Pick<Orcamento, "itens" | "outrosCustos">) {
  return o.itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0) + (o.outrosCustos || 0);
}

export function margem(valor: number, custo: number) {
  return valor > 0 ? (valor - custo) / valor : 0;
}

/** Preço que dá a margem desejada sobre o custo. */
export function precoSugerido(custo: number, margemAlvo: number) {
  if (custo <= 0 || margemAlvo >= 1) return 0;
  return Math.ceil(custo / (1 - margemAlvo) / 10) * 10;
}

export function validadeOrcamento(o: Orcamento) {
  return o.enviadoEm ? addDias(o.enviadoEm, o.validadeDias) : null;
}

export function orcamentoVencendo(o: Orcamento, ref = hoje()) {
  const v = validadeOrcamento(o);
  return o.situacao === "Enviado" && v != null && diffDias(ref, v) <= 7;
}

export const orcamentoTone: Record<SituacaoOrcamento, Tone> = { Enviado: "accent", Aprovado: "green", Recusado: "red", Rascunho: "gray" };

export const MOTIVOS_RECUSA = ["Preço acima do esperado", "Prazo de entrega", "Fechou com outra marcenaria", "Desistiu do móvel", "Outro motivo"];

/* ---------- Pedidos ---------- */

export function etapaFinal(config: Config) {
  return config.etapas[config.etapas.length - 1];
}

export function pedidoAberto(p: Pedido, config: Config) {
  return p.etapa !== etapaFinal(config);
}

export function pedidoAtrasado(p: Pedido, config: Config, ref = hoje()) {
  return pedidoAberto(p, config) && p.entrega < ref;
}

export function etapaTone(etapa: string, config: Config): Tone {
  const i = config.etapas.indexOf(etapa);
  const n = config.etapas.length;
  if (i <= 0) return "gray";
  if (i >= n - 2) return "green";
  return "accent";
}

/** "30/11 · 2 dias atrasado", "Hoje", "Sex, 4/12" */
export function textoEntrega(p: Pedido, config: Config, fmt: (iso: string) => string, ref = hoje()) {
  if (!pedidoAberto(p, config)) return `Entregue ${fmt(p.entregueEm ?? p.entrega)}`;
  const d = diffDias(ref, p.entrega);
  if (d < 0) return `${fmt(p.entrega)} · ${-d} ${d === -1 ? "dia atrasado" : "dias atrasado"}`;
  if (d === 0) return "Hoje";
  if (d === 1) return "Amanhã";
  return fmt(p.entrega);
}

export function parcelasDoPedido(db: DB, pedidoId: string) {
  return db.parcelas.filter((x) => x.pedidoId === pedidoId);
}

export function recebidoDoPedido(db: DB, pedidoId: string) {
  return parcelasDoPedido(db, pedidoId)
    .filter((x) => x.recebidoEm)
    .reduce((s, x) => s + x.valor, 0);
}

/* ---------- Recebimentos ---------- */

export type SituacaoParcela = "Recebido" | "Vencido" | "Pendente";

export function situacaoParcela(x: Parcela, db: DB, ref = hoje()): SituacaoParcela {
  if (x.recebidoEm) return "Recebido";
  if (x.vencimento) return x.vencimento < ref ? "Vencido" : "Pendente";
  const p = db.pedidos.find((p) => p.id === x.pedidoId);
  return p && !pedidoAberto(p, db.config) ? "Vencido" : "Pendente";
}

export const parcelaTone: Record<SituacaoParcela, Tone> = { Vencido: "red", Pendente: "gray", Recebido: "green" };

/** Data usada para ordenar e prever: vencimento ou entrega do pedido. */
export function dataPrevistaParcela(x: Parcela, db: DB) {
  if (x.vencimento) return x.vencimento;
  return db.pedidos.find((p) => p.id === x.pedidoId)?.entrega ?? "9999-12-31";
}

/** Planos de pagamento ao criar um pedido. */
export type PlanoPagamento = {
  sinalPct: number;
  formaSinal: string;
  restante: "entrega" | "parcelas";
  nParcelas: number;
  formaRestante: string;
};

export function gerarParcelas(pedidoId: string, valor: number, plano: PlanoPagamento, inicio: string, sinalRecebido: boolean, novoId: () => string): Parcela[] {
  const sinal = Math.round(valor * (plano.sinalPct / 100) * 100) / 100;
  const resto = Math.round((valor - sinal) * 100) / 100;
  const out: Parcela[] = [];
  const total = plano.restante === "parcelas" ? plano.nParcelas + (sinal > 0 ? 1 : 0) : 0;
  if (sinal > 0) {
    out.push({
      id: novoId(),
      pedidoId,
      descricao: total ? `Sinal · 1 de ${total}` : "Sinal",
      valor: sinal,
      vencimento: inicio,
      forma: plano.formaSinal,
      recebidoEm: sinalRecebido ? inicio : undefined,
    });
  }
  if (resto > 0) {
    if (plano.restante === "entrega") {
      out.push({ id: novoId(), pedidoId, descricao: sinal > 0 ? "Pagamento final" : "Pagamento na entrega", valor: resto, vencimento: null, forma: plano.formaRestante });
    } else {
      const n = Math.max(1, plano.nParcelas);
      const base = Math.floor((resto / n) * 100) / 100;
      for (let i = 0; i < n; i++) {
        const v = i === n - 1 ? Math.round((resto - base * (n - 1)) * 100) / 100 : base;
        const pos = i + 1 + (sinal > 0 ? 1 : 0);
        const venc = addDias(inicio, 30 * (i + 1));
        out.push({ id: novoId(), pedidoId, descricao: `Parcela ${pos} de ${total || n}`, valor: v, vencimento: venc, forma: plano.formaRestante });
      }
    }
  }
  return out;
}

/* ---------- Estoque e compras ---------- */

export function materialAcabando(m: Material) {
  return m.qtd < m.minimo;
}

export type SituacaoCompra = "Aguardando" | "Parcialmente recebida" | "Recebida";

export function situacaoCompra(c: Compra): SituacaoCompra {
  const rec = c.itens.reduce((s, i) => s + i.recebido, 0);
  const tot = c.itens.reduce((s, i) => s + i.qtd, 0);
  if (rec <= 0) return "Aguardando";
  if (rec >= tot) return "Recebida";
  return "Parcialmente recebida";
}

export const compraTone: Record<SituacaoCompra, Tone> = { Aguardando: "gray", "Parcialmente recebida": "accent", Recebida: "green" };

export function valorCompra(c: Compra) {
  return c.itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0);
}

export function resumoItensCompra(c: Compra, db: DB) {
  return c.itens
    .map((i) => {
      const m = db.materiais.find((m) => m.id === i.materialId);
      return `${i.qtd} ${m?.un ?? ""} ${m?.nome ?? "material"}`.replace(/\s+/g, " ");
    })
    .join(", ");
}

/* ---------- Agenda ---------- */

export const tipoTone: Record<string, Tone> = { Entrega: "accent", Instalação: "green", Medição: "blue", Visita: "gray" };

export type ItemAgenda = {
  key: string;
  tipo: "Entrega" | "Instalação" | "Medição" | "Visita";
  data: string;
  hora: string;
  titulo: string;
  detalhe: string;
  href?: string;
  compromissoId?: string;
  atrasado?: boolean;
};

/** Compromissos + entregas de pedidos em aberto, entre duas datas (inclusive). */
export function itensAgenda(db: DB, de: string, ate: string, ref = hoje()): ItemAgenda[] {
  const nome = (id?: string) => db.clientes.find((c) => c.id === id)?.nome ?? "";
  const out: ItemAgenda[] = [];
  for (const p of db.pedidos) {
    if (!pedidoAberto(p, db.config)) continue;
    // Pedido atrasado aparece no dia previsto.
    if (p.entrega >= de && p.entrega <= ate) {
      const atrasado = p.entrega < ref;
      out.push({
        key: `p-${p.id}`,
        tipo: "Entrega",
        data: p.entrega,
        hora: "",
        titulo: p.titulo,
        detalhe: `${nome(p.clienteId)}${atrasado ? " · atrasado" : ""}`,
        href: `/pedidos/${p.id}`,
        atrasado,
      });
    }
  }
  for (const c of db.compromissos) {
    if (c.data < de || c.data > ate) continue;
    const cli = nome(c.clienteId);
    out.push({
      key: `c-${c.id}`,
      tipo: c.tipo,
      data: c.data,
      hora: c.hora,
      titulo: c.titulo,
      detalhe: [cli, c.endereco].filter(Boolean).join(" · "),
      compromissoId: c.id,
    });
  }
  return out.sort((a, b) => (a.data + (a.hora || "00:00")).localeCompare(b.data + (b.hora || "00:00")));
}

/* ---------- Busca ---------- */

export function bate(busca: string, ...campos: (string | number | undefined | null)[]) {
  const q = norm(busca);
  if (!q) return true;
  return campos.some((c) => c != null && norm(String(c)).includes(q));
}

function norm(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function proximoNumero(lista: { numero: number }[], inicial: number) {
  return lista.reduce((m, x) => Math.max(m, x.numero), inicial - 1) + 1;
}

export function numeroFmt(n: number) {
  return String(n).padStart(3, "0");
}
