// Histórico de quem fez o quê (tabela "historico", gravada por gatilho no banco).
// Aqui ficam a leitura e a tradução de cada registro numa frase legível.

import { supabase } from "./nuvem";
import type { DB } from "./types";
import { brl, fmtDataCompleta } from "./format";
import { numeroFmt } from "./regras";

export type Registro = {
  id: number;
  em: string;
  email: string;
  nome: string;
  tabela: string;
  registro: string;
  acao: "criou" | "alterou" | "excluiu";
  rotulo: string;
  numero: number | null;
  antes: Record<string, unknown> | null;
  depois: Record<string, unknown> | null;
};

export const AREAS: { nome: string; tabelas: string[] }[] = [
  { nome: "Todas as áreas", tabelas: [] },
  { nome: "Orçamentos", tabelas: ["orcamentos"] },
  { nome: "Pedidos", tabelas: ["pedidos"] },
  { nome: "Clientes", tabelas: ["clientes"] },
  { nome: "Recebimentos e financeiro", tabelas: ["parcelas", "despesas"] },
  { nome: "Agenda", tabelas: ["compromissos"] },
  { nome: "Estoque", tabelas: ["materiais", "movimentacoes"] },
  { nome: "Compras e fornecedores", tabelas: ["compras", "fornecedores"] },
  { nome: "Configurações", tabelas: ["config"] },
];

export async function listarHistorico(f: { de?: number; ate?: number; email?: string; tabelas?: string[]; pedidoOuRegistro?: { tabela: string; id: string } }) {
  let q = supabase().from("historico").select("*").order("em", { ascending: false }).order("id", { ascending: false });
  if (f.email) q = q.eq("email", f.email);
  if (f.tabelas?.length) q = q.in("tabela", f.tabelas);
  if (f.pedidoOuRegistro) {
    const { tabela, id } = f.pedidoOuRegistro;
    // O próprio item e, para pedidos, as parcelas dele.
    q = tabela === "pedidos" ? q.or(`and(tabela.eq.pedidos,registro.eq.${id}),depois->>pedido_id.eq.${id},antes->>pedido_id.eq.${id}`) : q.eq("tabela", tabela).eq("registro", id);
  }
  const { data, error } = await q.range(f.de ?? 0, f.ate ?? 49);
  if (error) throw error;
  return data as Registro[];
}

/* ---------- Tradução ---------- */

const CAMPOS: Record<string, string> = {
  titulo: "título",
  nome: "nome",
  descricao: "descrição",
  valor: "valor",
  custo_previsto: "custo previsto",
  outros_custos: "outros custos",
  entrega: "data de entrega",
  etapa: "etapa",
  situacao: "situação",
  prazo_dias: "prazo",
  validade_dias: "validade",
  condicoes: "condições",
  itens: "itens",
  obs: "observações",
  telefone: "telefone",
  bairro: "bairro",
  endereco: "endereço",
  vencimento: "vencimento",
  forma: "forma de pagamento",
  recebido_em: "recebimento",
  pago_em: "pagamento",
  categoria: "categoria",
  detalhe: "detalhe",
  qtd: "quantidade",
  minimo: "estoque mínimo",
  custo: "custo",
  data: "data",
  hora: "hora",
  tipo: "tipo",
  previsao: "previsão",
  contato: "contato",
  cliente_id: "cliente",
  fornecedor_id: "fornecedor",
  motivo_recusa: "motivo da recusa",
  enviado_em: "data de envio",
  respondido_em: "data da resposta",
  entregue_em: "data de entrega realizada",
  slogan: "slogan",
  whatsapp: "WhatsApp",
  email: "e-mail",
  logo: "logo",
  etapas: "etapas da produção",
  formas: "formas de pagamento",
  margemPadrao: "margem padrão",
  sinalPadrao: "sinal padrão",
  validadeDias: "validade padrão",
  prazoDias: "prazo padrão",
};
const DINHEIRO = new Set(["valor", "custo_previsto", "outros_custos", "custo"]);
const DATAS = new Set(["entrega", "vencimento", "recebido_em", "pago_em", "data", "previsao", "enviado_em", "respondido_em", "entregue_em", "criado_em"]);
const IGNORAR = new Set(["id", "criado_em", "numero"]);

function valorLegivel(campo: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "vazio";
  if (DINHEIRO.has(campo) && typeof v === "number") return brl(v);
  if (DATAS.has(campo) && typeof v === "string") return fmtDataCompleta(v);
  if (campo.endsWith("_dias") && typeof v === "number") return `${v} dias`;
  if (Array.isArray(v)) return `${v.length} ${v.length === 1 ? "item" : "itens"}`;
  if (typeof v === "object") return "alterado";
  const s = String(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}

/** Nome do item, com artigo: "o pedido Nº 096 · Cozinha". */
function alvo(r: Registro, db: DB | null): string {
  const n = r.numero != null ? `Nº ${numeroFmt(r.numero)}` : "";
  const dados = (r.depois ?? r.antes ?? {}) as Record<string, unknown>;
  const pedidoNum = () => {
    const p = db?.pedidos.find((x) => x.id === dados.pedido_id);
    return p ? ` do pedido Nº ${numeroFmt(p.numero)}` : "";
  };
  switch (r.tabela) {
    case "orcamentos":
      return `o orçamento ${n}${r.rotulo ? ` · ${r.rotulo}` : ""}`;
    case "pedidos":
      return `o pedido ${n}${r.rotulo ? ` · ${r.rotulo}` : ""}`;
    case "clientes":
      return `o cliente ${r.rotulo}`;
    case "parcelas":
      return `a parcela${r.rotulo ? ` “${r.rotulo}”` : ""}${pedidoNum()}`;
    case "despesas":
      return `a despesa ${r.rotulo}`;
    case "compromissos":
      return `o compromisso ${r.rotulo}`;
    case "materiais":
      return `o material ${r.rotulo}`;
    case "movimentacoes": {
      const m = db?.materiais.find((x) => x.id === dados.material_id);
      return `uma movimentação de estoque${m ? ` de ${m.nome}` : ""}`;
    }
    case "fornecedores":
      return `o fornecedor ${r.rotulo}`;
    case "compras":
      return `a compra ${n}`;
    case "config":
      return "as configurações";
    default:
      return r.rotulo || r.tabela;
  }
}

/** "o pedido" -> "do pedido", "a parcela" -> "da parcela", "as configurações" -> "das configurações". */
function de(quem: string) {
  const m = quem.match(/^(o|a|os|as) (.*)$/);
  if (m) return `d${m[1]} ${m[2]}`;
  if (quem.startsWith("uma ")) return `de ${quem}`;
  return `de ${quem}`;
}

export type Frase = { texto: string; detalhes: string[]; href?: string };

export function descrever(r: Registro, db: DB | null): Frase {
  const a = (r.antes ?? {}) as Record<string, unknown>;
  const d = (r.depois ?? {}) as Record<string, unknown>;
  const quem = alvo(r, db);
  const existe = (lista?: { id: string }[]) => Boolean(lista?.some((x) => x.id === r.registro));
  const href =
    r.acao === "excluiu"
      ? undefined
      : r.tabela === "pedidos" && existe(db?.pedidos)
        ? `/pedidos/${r.registro}`
        : r.tabela === "orcamentos" && existe(db?.orcamentos)
          ? `/orcamentos/${r.registro}`
          : r.tabela === "clientes" && existe(db?.clientes)
            ? `/clientes/${r.registro}`
            : r.tabela === "parcelas" && typeof (d.pedido_id ?? a.pedido_id) === "string" && db?.pedidos.some((p) => p.id === (d.pedido_id ?? a.pedido_id))
              ? `/pedidos/${d.pedido_id ?? a.pedido_id}`
              : undefined;

  if (r.acao === "criou") {
    if (r.tabela === "movimentacoes") {
      const m = db?.materiais.find((x) => x.id === d.material_id);
      return { texto: `registrou ${String(d.tipo ?? "movimentação").toLowerCase()} de ${d.qtd ?? ""} ${m?.un ?? ""} de ${m?.nome ?? "material"}`.replace(/\s+/g, " "), detalhes: [], href };
    }
    const extra = typeof d.valor === "number" && r.tabela !== "config" ? [`Valor: ${brl(d.valor)}`] : [];
    return { texto: `criou ${quem}`, detalhes: extra, href };
  }
  if (r.acao === "excluiu") return { texto: `excluiu ${quem}`, detalhes: [], href };

  const campos = Object.keys(d).filter((k) => !IGNORAR.has(k));
  // Frases específicas para as mudanças mais comuns.
  if (campos.length === 1 || (campos.length === 2 && campos.includes("enviado_em")) || (campos.includes("situacao") && campos.length <= 3)) {
    if (campos.includes("etapa") && r.tabela === "pedidos") return { texto: `mudou a etapa ${de(quem)} de ${valorLegivel("etapa", a.etapa)} para ${valorLegivel("etapa", d.etapa)}`, detalhes: [], href };
    if (campos.includes("situacao") && r.tabela === "orcamentos") {
      const motivo = typeof d.motivo_recusa === "string" && d.motivo_recusa ? [`Motivo: ${d.motivo_recusa}`] : [];
      return { texto: `marcou ${quem} como ${String(d.situacao)}`, detalhes: motivo, href };
    }
  }
  if (r.tabela === "parcelas" && campos.includes("recebido_em")) {
    const parcela = db?.parcelas.find((x) => x.id === r.registro);
    const valor = typeof d.valor === "number" ? d.valor : parcela?.valor;
    return d.recebido_em
      ? { texto: `registrou o recebimento ${de(quem)}${valor != null ? ` (${brl(valor)})` : ""}`, detalhes: d.forma ? [`Forma: ${d.forma}`] : [], href }
      : { texto: `desfez o recebimento ${de(quem)}`, detalhes: [], href };
  }
  if (r.tabela === "despesas" && campos.includes("pago_em")) return { texto: d.pago_em ? `marcou como paga ${quem}` : `desmarcou o pagamento ${de(quem)}`, detalhes: [], href };
  if (r.tabela === "pedidos" && campos.includes("entregue_em") && d.entregue_em) return { texto: `marcou ${quem} como entregue`, detalhes: [], href };
  if (r.tabela === "compras" && campos.length === 1 && campos[0] === "itens") return { texto: `atualizou o recebimento de ${quem}`, detalhes: [], href };

  const detalhes = campos.map((k) => `${(CAMPOS[k] ?? k).replace(/^./, (c) => c.toUpperCase())}: ${valorLegivel(k, a[k])} → ${valorLegivel(k, d[k])}`);
  const nomes = campos.map((k) => CAMPOS[k] ?? k);
  const lista = nomes.length <= 3 ? nomes.join(", ").replace(/, ([^,]*)$/, " e $1") : `${nomes.length} campos`;
  return { texto: `alterou ${lista} ${de(quem)}`, detalhes, href };
}

/** "Hoje", "Ontem" ou "segunda-feira, 21/12". */
export function rotuloDia(iso: string) {
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);
  const mesmo = (x: Date, y: Date) => x.toDateString() === y.toDateString();
  if (mesmo(d, hoje)) return "Hoje";
  if (mesmo(d, ontem)) return "Ontem";
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }).replace(/^./, (c) => c.toUpperCase());
}

export const horaDe = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
