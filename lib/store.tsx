"use client";

// Camada de dados. As telas usam só useDB() e useAcoes().
// Sem .env.local: modo local, tudo salvo no navegador (localStorage), com dados de exemplo.
// Com as chaves do Supabase: login, dados no banco e gravação automática do que mudou.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Cliente, Compra, Compromisso, Config, DB, Despesa, Fornecedor, Material, Movimentacao, Orcamento, Parcela, Pedido, TipoMov } from "./types";
import { criarSeed, VERSAO_DB } from "./seed";
import { hoje, uid } from "./format";
import { etapaFinal, gerarParcelas, numeroFmt, proximoNumero, valorCompra, type PlanoPagamento } from "./regras";
import { carregar, dbVazio, diferencas, gravar, nuvemAtiva, semPermissao, supabase, temMudanca } from "./nuvem";
import { AceitarConvite, BancoVazio, ErroCarregar, Login, NovaSenha, SemAcesso } from "@/components/Login";
import { carregarPerfil } from "./equipe";
import { PERFIL_LOCAL, podeRota, primeiraRota, type Perfil } from "./permissoes";
import { usePathname, useRouter } from "next/navigation";
import { SemPermissao } from "@/components/SemPermissao";

const CHAVE = "planned:db";

export type StatusSync = "salvo" | "salvando" | "erro";
type Ctx = {
  db: DB | null;
  update: (fn: (db: DB) => DB) => void;
  resetar: () => void;
  modo: "local" | "nuvem";
  status: StatusSync;
  usuario: string | null;
  perfil: Perfil | null;
  sair: () => void;
  tentarDeNovo: () => void;
};
const StoreCtx = createContext<Ctx | null>(null);

function lerLocal(): DB | null {
  try {
    const raw = localStorage.getItem(CHAVE);
    const lido = raw ? (JSON.parse(raw) as DB) : null;
    return lido && lido.versao === VERSAO_DB ? lido : null;
  } catch {
    return null; // dado corrompido: volta ao exemplo
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  return nuvemAtiva ? <ProviderNuvem>{children}</ProviderNuvem> : <ProviderLocal>{children}</ProviderLocal>;
}

/* ---------- Modo local: tudo no navegador ---------- */

function ProviderLocal({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);

  useEffect(() => {
    setDb(lerLocal() ?? criarSeed());
  }, []);

  useEffect(() => {
    if (db) localStorage.setItem(CHAVE, JSON.stringify(db));
  }, [db]);

  const update = useCallback((fn: (db: DB) => DB) => setDb((d) => (d ? fn(d) : d)), []);
  const resetar = useCallback(() => setDb(criarSeed()), []);
  const value = useMemo<Ctx>(
    () => ({ db, update, resetar, modo: "local", status: "salvo", usuario: null, perfil: PERFIL_LOCAL, sair: () => {}, tentarDeNovo: () => {} }),
    [db, update, resetar],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

/* ---------- Modo nuvem: Supabase com login ---------- */

type Fase = "verificando" | "login" | "convite" | "novaSenha" | "carregando" | "vazio" | "semAcesso" | "erro" | "pronto";

function ProviderNuvem({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<Fase>("verificando");
  const [usuario, setUsuario] = useState<string | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [db, setDb] = useState<DB | null>(null);
  const [status, setStatus] = useState<StatusSync>("salvo");

  // Último estado confirmado no banco. Cada gravação manda só a diferença para ele.
  const base = useRef<DB | null>(null);
  const atual = useRef<DB | null>(null);
  const gravando = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  atual.current = db;

  const abrir = useCallback(async () => {
    setFase("carregando");
    try {
      // Quem não está na equipe (ou foi desativado) não vê nada: avisa em vez de mostrar o banco vazio.
      const { data: sessao } = await supabase().auth.getUser();
      const p = sessao.user?.email ? await carregarPerfil(sessao.user.email) : null;
      setPerfil(p);
      if (!p) {
        setFase("semAcesso");
        return;
      }
      const r = await carregar();
      base.current = r.db;
      setDb(r.db);
      setFase(r.vazio ? "vazio" : "pronto");
    } catch (e) {
      console.error(e);
      setFase("erro");
    }
  }, []);

  // Sessão: entra direto se já fez login neste aparelho.
  useEffect(() => {
    const sb = supabase();
    // Link de recuperação de senha chega com "type=recovery" no endereço.
    const recuperando = /type=recovery/.test(window.location.hash + window.location.search);
    // Link de convite: a pessoa cria o próprio acesso, com ou sem alguém logado neste aparelho.
    if (window.location.pathname.startsWith("/convite")) {
      setFase("convite");
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      if (data.session) {
        setUsuario(data.session.user.email ?? "");
        if (recuperando) setFase("novaSenha");
        else abrir();
      } else setFase("login");
    });
    const { data } = sb.auth.onAuthStateChange((ev, sessao) => {
      if (ev === "PASSWORD_RECOVERY") {
        // Veio pelo link do e-mail "Esqueci minha senha": pede a senha nova antes de abrir o app.
        if (sessao) setUsuario(sessao.user.email ?? "");
        setFase("novaSenha");
      } else if (ev === "SIGNED_OUT") {
        setUsuario(null);
        setPerfil(null);
        setDb(null);
        base.current = null;
        setFase("login");
      } else if (ev === "SIGNED_IN" && sessao) {
        setUsuario(sessao.user.email ?? "");
      }
    });
    return () => data.subscription.unsubscribe();
  }, [abrir]);

  const descarregar = useCallback(async () => {
    if (gravando.current || !base.current || !atual.current) return;
    const alvo = atual.current;
    const m = diferencas(base.current, alvo);
    if (!temMudanca(m)) {
      setStatus("salvo");
      return;
    }
    gravando.current = true;
    setStatus("salvando");
    try {
      await gravar(m);
      base.current = alvo;
      gravando.current = false;
      // Se mudou algo enquanto gravava, grava de novo.
      if (atual.current !== alvo) descarregar();
      else setStatus("salvo");
    } catch (e) {
      console.error(e);
      gravando.current = false;
      setStatus("erro");
    }
  }, []);

  useEffect(() => {
    if (fase !== "pronto" || !db || db === base.current) return;
    setStatus("salvando");
    clearTimeout(timer.current);
    timer.current = setTimeout(descarregar, 400);
  }, [db, fase, descarregar]);

  // Volta para o app (outro aparelho pode ter mexido): recarrega se não há nada pendente.
  useEffect(() => {
    if (fase !== "pronto") return;
    const aoVoltar = async () => {
      if (document.visibilityState !== "visible" || gravando.current || atual.current !== base.current) return;
      try {
        const r = await carregar();
        if (atual.current !== base.current || gravando.current) return;
        base.current = r.db;
        setDb(r.db);
      } catch {
        /* sem internet: segue com o que tem */
      }
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, [fase]);

  // Avisa antes de fechar com alteração ainda não salva.
  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (atual.current !== base.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, []);

  const update = useCallback((fn: (db: DB) => DB) => setDb((d) => (d ? fn(d) : d)), []);
  const sair = useCallback(() => {
    supabase().auth.signOut();
  }, []);
  const tentarDeNovo = useCallback(() => {
    if (fase === "erro") abrir();
    else descarregar();
  }, [fase, abrir, descarregar]);
  const value = useMemo<Ctx>(
    () => ({ db, update, resetar: () => {}, modo: "nuvem", status, usuario, perfil, sair, tentarDeNovo }),
    [db, update, status, usuario, perfil, sair, tentarDeNovo],
  );

  if (fase === "verificando" || fase === "carregando") return <div className="py-24 text-center text-sm text-muted">Carregando…</div>;
  if (fase === "convite") return <AceitarConvite />;
  if (fase === "login") return <Login onEntrou={abrir} />;
  if (fase === "novaSenha") return <NovaSenha onPronto={abrir} />;
  if (fase === "erro") return <ErroCarregar onTentar={abrir} onSair={sair} />;
  if (fase === "semAcesso") return <SemAcesso email={usuario ?? ""} onTentar={abrir} onSair={sair} />;
  if (fase === "vazio")
    return (
      <BancoVazio
        temLocal={Boolean(lerLocal())}
        onEscolher={async (usarLocal) => {
          // Grava na hora (inclusive os Dados da Planned) antes de abrir o app. Se o banco recusar,
          // o login não está liberado na equipe: mostra isso em vez de voltar para esta tela a cada recarga.
          const novo = usarLocal ? (lerLocal() ?? dbVazio()) : dbVazio();
          try {
            await gravar(diferencas({ ...dbVazio(), config: {} as Config }, novo));
            base.current = novo;
            setDb(novo);
            setFase("pronto");
          } catch (e) {
            console.error(e);
            setFase(semPermissao(e) ? "semAcesso" : "erro");
          }
        }}
      />
    );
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

/** Modo de armazenamento, status da gravação e conta. */
export function useConta() {
  const { modo, status, usuario, perfil, sair, tentarDeNovo } = useCtx();
  return { modo, status, usuario, perfil, sair, tentarDeNovo };
}

/** Mostra a tela quando o banco carregou e a pessoa tem permissão para ela. */
export function Pronto({ children }: { children: ReactNode }) {
  const { db, perfil } = useCtx();
  const pathname = usePathname();
  const router = useRouter();
  const liberado = podeRota(perfil, pathname);
  // Sem acesso ao Início: abre direto no primeiro módulo liberado.
  const desviar = Boolean(db) && pathname === "/" && !liberado;
  useEffect(() => {
    if (desviar) router.replace(primeiraRota(perfil));
  }, [desviar, perfil, router]);
  if (!db || desviar) return <div className="py-24 text-center text-sm text-muted">Carregando…</div>;
  if (!liberado) return <SemPermissao voltar={primeiraRota(perfil)} />;
  return <>{children}</>;
}

/** Diz se a pessoa logada pode abrir uma rota (para esconder links e menus). */
export function usePode() {
  const { perfil } = useCtx();
  return useCallback((href: string) => podeRota(perfil, href), [perfil]);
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
