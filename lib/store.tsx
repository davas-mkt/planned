"use client";

// Camada de dados do esboço: tudo fica salvo no navegador (localStorage).
// Quando o Supabase entrar, as telas continuam usando useDB() e useAcoes();
// só a implementação daqui muda.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Cliente, Compra, Compromisso, Config, DB, Despesa, Fornecedor, Material, Movimentacao, Orcamento, Parcela, Pedido, TipoMov } from "./types";
import { criarSeed, VERSAO_DB } from "./seed";
import { hoje, uid } from "./format";
import { etapaFinal, gerarParcelas, numeroFmt, proximoNumero, valorCompra, type PlanoPagamento } from "./regras";

const CHAVE = "planned:db";

type Ctx = { db: DB | null; update: (fn: (db: DB) => DB) => void; resetar: () => void };
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);

  useEffect(() => {
    let inicial: DB | null = null;
    try {
      const raw = localStorage.getItem(CHAVE);
      const lido = raw ? (JSON.parse(raw) as DB) : null;
      if (lido && lido.versao === VERSAO_DB) inicial = lido;
    } catch {
      /* dado corrompido: volta ao exemplo */
    }
    setDb(inicial ?? criarSeed());
  }, []);

  useEffect(() => {
    if (db) localStorage.setItem(CHAVE, JSON.stringify(db));
  }, [db]);

  const update = useCallback((fn: (db: DB) => DB) => setDb((d) => (d ? fn(d) : d)), []);
  const resetar = useCallback(() => setDb(criarSeed()), []);
  const value = useMemo(() => ({ db, update, resetar }), [db, update, resetar]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

function useCtx() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("StoreProvider ausente");
  return c;
}

/** Banco carregado. Só usar dentro de <Pronto>. */
export function useDB(): DB {
  const { db } = useCtx();
  if (!db) throw new Error("Banco ainda não carregado");
  return db;
}

/** Banco ou null enquanto carrega (menu lateral, por exemplo). */
export function useDBTalvez() {
  return useCtx().db;
}

export function Pronto({ children }: { children: ReactNode }) {
  const { db } = useCtx();
  if (!db) return <div className="py-24 text-center text-sm text-muted">Carregando…</div>;
  return <>{children}</>;
}

/* ---------- Ações ---------- */

type Input<T> = Omit<T, "id">;
const sub = <T extends { id: string }>(lista: T[], item: T) => lista.map((x) => (x.id === item.id ? item : x));

export function useAcoes() {
  const { update, resetar } = useCtx();
  return useMemo(() => criarAcoes(update, resetar), [update, resetar]);
}

function criarAcoes(update: Ctx["update"], resetar: () => void) {
  const mov = (materialId: string, tipo: TipoMov, qtd: number, extra: Partial<Movimentacao> = {}) =>
    (db: DB): DB => ({
      ...db,
      materiais: db.materiais.map((m) => (m.id === materialId ? { ...m, qtd: Math.max(0, Math.round((m.qtd + qtd) * 100) / 100) } : m)),
      movimentacoes: [...db.movimentacoes, { id: uid(), materialId, tipo, qtd, data: hoje(), obs: "", ...extra }],
    });

  return {
    resetar,

    /* Clientes */
    salvarCliente(c: Input<Cliente> & { id?: string }) {
      const id = c.id ?? uid();
      update((db) => ({ ...db, clientes: c.id ? sub(db.clientes, { ...c, id }) : [...db.clientes, { ...c, id }] }));
      return id;
    },
    excluirCliente(id: string) {
      update((db) => ({ ...db, clientes: db.clientes.filter((c) => c.id !== id) }));
    },

    /* Orçamentos */
    salvarOrcamento(o: Omit<Orcamento, "id" | "numero"> & { id?: string; numero?: number }) {
      const id = o.id ?? uid();
      update((db) => {
        const numero = o.numero ?? proximoNumero(db.orcamentos, 1);
        const full = { ...o, id, numero } as Orcamento;
        return { ...db, orcamentos: o.id ? sub(db.orcamentos, full) : [...db.orcamentos, full] };
      });
      return id;
    },
    marcarEnviado(id: string) {
      update((db) => ({
        ...db,
        orcamentos: db.orcamentos.map((o) => (o.id === id && o.situacao === "Rascunho" ? { ...o, situacao: "Enviado", enviadoEm: hoje() } : o)),
      }));
    },
    recusarOrcamento(id: string, motivo: string) {
      update((db) => ({
        ...db,
        orcamentos: db.orcamentos.map((o) => (o.id === id ? { ...o, situacao: "Recusado", respondidoEm: hoje(), motivoRecusa: motivo, enviadoEm: o.enviadoEm ?? hoje() } : o)),
      }));
    },
    reabrirOrcamento(id: string) {
      update((db) => ({
        ...db,
        orcamentos: db.orcamentos.map((o) => (o.id === id ? { ...o, situacao: o.enviadoEm ? "Enviado" : "Rascunho", respondidoEm: undefined, motivoRecusa: undefined } : o)),
      }));
    },
    duplicarOrcamento(id: string) {
      const novo = uid();
      update((db) => {
        const o = db.orcamentos.find((x) => x.id === id);
        if (!o) return db;
        const copia: Orcamento = {
          ...o,
          id: novo,
          numero: proximoNumero(db.orcamentos, 1),
          titulo: `${o.titulo} (cópia)`,
          itens: o.itens.map((i) => ({ ...i, id: uid() })),
          situacao: "Rascunho",
          criadoEm: hoje(),
          enviadoEm: undefined,
          respondidoEm: undefined,
          motivoRecusa: undefined,
          pedidoId: undefined,
        };
        return { ...db, orcamentos: [...db.orcamentos, copia] };
      });
      return novo;
    },
    excluirOrcamento(id: string) {
      update((db) => ({ ...db, orcamentos: db.orcamentos.filter((o) => o.id !== id) }));
    },

    /* Pedidos */
    criarPedido(p: Omit<Pedido, "id" | "numero" | "etapa" | "criadoEm">, plano: PlanoPagamento, sinalRecebido: boolean) {
      const id = uid();
      update((db) => {
        const pedido: Pedido = { ...p, id, numero: proximoNumero(db.pedidos, 1), etapa: db.config.etapas[0], criadoEm: hoje() };
        const novas = gerarParcelas(id, p.valor, plano, hoje(), sinalRecebido, uid);
        return {
          ...db,
          pedidos: [...db.pedidos, pedido],
          parcelas: [...db.parcelas, ...novas],
          orcamentos: p.orcamentoId
            ? db.orcamentos.map((o) => (o.id === p.orcamentoId ? { ...o, situacao: "Aprovado", respondidoEm: hoje(), pedidoId: id, enviadoEm: o.enviadoEm ?? hoje() } : o))
            : db.orcamentos,
        };
      });
      return id;
    },
    salvarPedido(p: Pedido) {
      update((db) => ({ ...db, pedidos: sub(db.pedidos, p) }));
    },
    mudarEtapa(id: string, etapa: string) {
      update((db) => {
        const final = etapaFinal(db.config);
        return {
          ...db,
          pedidos: db.pedidos.map((p) => (p.id === id ? { ...p, etapa, entregueEm: etapa === final ? (p.entregueEm ?? hoje()) : undefined } : p)),
        };
      });
    },
    excluirPedido(id: string) {
      update((db) => ({
        ...db,
        pedidos: db.pedidos.filter((p) => p.id !== id),
        parcelas: db.parcelas.filter((x) => x.pedidoId !== id),
        orcamentos: db.orcamentos.map((o) => (o.pedidoId === id ? { ...o, pedidoId: undefined, situacao: "Enviado", respondidoEm: undefined } : o)),
      }));
    },

    /* Recebimentos */
    salvarParcela(x: Input<Parcela> & { id?: string }) {
      update((db) => ({ ...db, parcelas: x.id ? sub(db.parcelas, x as Parcela) : [...db.parcelas, { ...x, id: uid() }] }));
    },
    registrarPagamento(id: string, data: string, forma: string, valor: number) {
      update((db) => {
        const x = db.parcelas.find((p) => p.id === id);
        if (!x) return db;
        const resto = Math.round((x.valor - valor) * 100) / 100;
        const pago: Parcela = { ...x, valor: Math.min(valor, x.valor), forma, recebidoEm: data };
        // Pagamento parcial: o que faltou vira uma nova parcela com o mesmo vencimento.
        const extra: Parcela[] = resto > 0 ? [{ ...x, id: uid(), valor: resto, descricao: `${x.descricao} (restante)`, recebidoEm: undefined }] : [];
        return { ...db, parcelas: [...sub(db.parcelas, pago), ...extra] };
      });
    },
    desfazerPagamento(id: string) {
      update((db) => ({ ...db, parcelas: db.parcelas.map((x) => (x.id === id ? { ...x, recebidoEm: undefined } : x)) }));
    },
    excluirParcela(id: string) {
      update((db) => ({ ...db, parcelas: db.parcelas.filter((x) => x.id !== id) }));
    },

    /* Agenda */
    salvarCompromisso(c: Input<Compromisso> & { id?: string }) {
      update((db) => ({ ...db, compromissos: c.id ? sub(db.compromissos, c as Compromisso) : [...db.compromissos, { ...c, id: uid() }] }));
    },
    excluirCompromisso(id: string) {
      update((db) => ({ ...db, compromissos: db.compromissos.filter((c) => c.id !== id) }));
    },

    /* Financeiro */
    salvarDespesa(x: Input<Despesa> & { id?: string }) {
      update((db) => ({ ...db, despesas: x.id ? sub(db.despesas, x as Despesa) : [...db.despesas, { ...x, id: uid() }] }));
    },
    pagarDespesa(id: string, data: string) {
      update((db) => ({ ...db, despesas: db.despesas.map((x) => (x.id === id ? { ...x, pagoEm: data } : x)) }));
    },
    desfazerDespesa(id: string) {
      update((db) => ({ ...db, despesas: db.despesas.map((x) => (x.id === id ? { ...x, pagoEm: undefined } : x)) }));
    },
    excluirDespesa(id: string) {
      update((db) => ({ ...db, despesas: db.despesas.filter((x) => x.id !== id) }));
    },

    /* Estoque */
    salvarMaterial(m: Input<Material> & { id?: string }) {
      const id = m.id ?? uid();
      update((db) => ({ ...db, materiais: m.id ? sub(db.materiais, { ...m, id }) : [...db.materiais, { ...m, id }] }));
      return id;
    },
    excluirMaterial(id: string) {
      update((db) => ({ ...db, materiais: db.materiais.filter((m) => m.id !== id) }));
    },
    movimentar(materialId: string, tipo: TipoMov, qtd: number, extra: Partial<Movimentacao> = {}) {
      update(mov(materialId, tipo, qtd, extra));
    },
    /** Contagem: ajusta o estoque para a quantidade contada. */
    ajustarEstoque(materialId: string, contado: number, obs: string) {
      update((db) => {
        const m = db.materiais.find((x) => x.id === materialId);
        if (!m) return db;
        const delta = Math.round((contado - m.qtd) * 100) / 100;
        return delta === 0 ? db : mov(materialId, "Ajuste", delta, { obs })(db);
      });
    },

    /* Compras */
    salvarFornecedor(f: Input<Fornecedor> & { id?: string }) {
      const id = f.id ?? uid();
      update((db) => ({ ...db, fornecedores: f.id ? sub(db.fornecedores, { ...f, id }) : [...db.fornecedores, { ...f, id }] }));
      return id;
    },
    excluirFornecedor(id: string) {
      update((db) => ({ ...db, fornecedores: db.fornecedores.filter((f) => f.id !== id) }));
    },
    /** Cria a compra e a conta a pagar correspondente. */
    criarCompra(c: Omit<Compra, "id" | "numero" | "despesaId">, vencimento: string, pago: boolean) {
      const id = uid();
      update((db) => {
        const numero = proximoNumero(db.compras, 1);
        const despesaId = uid();
        const forn = db.fornecedores.find((f) => f.id === c.fornecedorId);
        const detalhe = c.itens
          .map((i) => {
            const m = db.materiais.find((x) => x.id === i.materialId);
            return `${i.qtd} ${m?.un ?? ""} ${m?.nome ?? ""}`.replace(/\s+/g, " ").trim();
          })
          .join(", ");
        const compra: Compra = { ...c, id, numero, despesaId };
        const despesa: Despesa = {
          id: despesaId,
          descricao: `Compra ${numeroFmt(numero)} · ${forn?.nome ?? "Fornecedor"}`,
          detalhe,
          categoria: "Material",
          forma: c.forma,
          valor: valorCompra(compra),
          vencimento,
          pagoEm: pago ? hoje() : undefined,
          compraId: id,
        };
        return { ...db, compras: [...db.compras, compra], despesas: [...db.despesas, despesa] };
      });
      return id;
    },
    /** Confirma a chegada: soma ao estoque e atualiza o custo do material. */
    receberCompra(compraId: string, recebidos: Record<string, number>) {
      update((db) => {
        const c = db.compras.find((x) => x.id === compraId);
        if (!c) return db;
        let novo = db;
        const itens = c.itens.map((i) => {
          const q = Math.max(0, Math.min(recebidos[i.id] ?? 0, i.qtd - i.recebido));
          if (q > 0) {
            novo = mov(i.materialId, "Entrada", q, { compraId })(novo);
            novo = { ...novo, materiais: novo.materiais.map((m) => (m.id === i.materialId ? { ...m, custo: i.custoUnit } : m)) };
          }
          return { ...i, recebido: i.recebido + q };
        });
        return { ...novo, compras: novo.compras.map((x) => (x.id === compraId ? { ...x, itens } : x)) };
      });
    },
    excluirCompra(id: string) {
      update((db) => ({
        ...db,
        compras: db.compras.filter((c) => c.id !== id),
        despesas: db.despesas.filter((d) => d.compraId !== id),
      }));
    },

    /* Configurações */
    /** `renomear` leva o nome antigo de cada etapa ao novo. */
    salvarConfig(config: Config, renomear: Record<string, string> = {}) {
      update((db) => {
        // Etapas renomeadas seguem com os pedidos; etapa removida manda o pedido para a primeira.
        const pedidos = db.pedidos.map((p) => {
          const etapa = renomear[p.etapa] ?? p.etapa;
          if (config.etapas.includes(etapa)) return etapa === p.etapa ? p : { ...p, etapa };
          return { ...p, etapa: p.entregueEm ? etapaFinal(config) : config.etapas[0] };
        });
        return { ...db, config, pedidos };
      });
    },
  };
}

export type Acoes = ReturnType<typeof criarAcoes>;
