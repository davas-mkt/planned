"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { Button, Field, Input, Modal, Select, Textarea } from "./ui";
import { useAcoes, useDB } from "@/lib/store";
import { brl, hoje, numStr, parseNum } from "@/lib/format";
import type { CategoriaMaterial, Cliente, Compromisso, Despesa, Fornecedor, Material, Parcela, TipoMov } from "@/lib/types";
import type { PlanoPagamento } from "@/lib/regras";

export function useFormas() {
  const db = useDB();
  return db.config.formas.filter((f) => f.ativo).map((f) => f.nome);
}

function Rodape({ onCancel, salvar = "Salvar", disabled, extra }: { onCancel: () => void; salvar?: string; disabled?: boolean; extra?: ReactNode }) {
  return (
    <>
      {extra}
      <Button variant="secondary" icon={null} onClick={onCancel}>
        Cancelar
      </Button>
      <Button icon={null} type="submit" disabled={disabled}>
        {salvar}
      </Button>
    </>
  );
}

/** Modal com <form>: Enter salva. */
function FormModal({ open, onClose, title, sub, onSubmit, children, footer, wide }: { open: boolean; onClose: () => void; title: string; sub?: string; onSubmit: () => void; children: ReactNode; footer: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title} sub={sub} wide={wide}>
      <form
        className="flex flex-col gap-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSubmit();
        }}
      >
        {children}
        <div className="-mx-5 mt-1 flex flex-col-reverse gap-2.5 border-t border-line px-5 pt-4 md:-mx-6 md:flex-row md:justify-end md:px-6">{footer}</div>
      </form>
    </Modal>
  );
}

/* ---------- Confirmação ---------- */

export function Confirmar({ open, onClose, onConfirm, title, children, botao = "Excluir" }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; children?: ReactNode; botao?: string }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            icon={null}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {botao}
          </Button>
        </>
      }
    >
      {children && <p className="text-[15px] text-muted">{children}</p>}
    </Modal>
  );
}

/* ---------- Cliente ---------- */

export function ClienteModal({ open, onClose, cliente, onSalvo, nomeInicial = "" }: { open: boolean; onClose: () => void; cliente?: Cliente; onSalvo?: (id: string) => void; nomeInicial?: string }) {
  const acoes = useAcoes();
  const [f, setF] = useState(() => cliente ?? { nome: nomeInicial, telefone: "", bairro: "", endereco: "", obs: "", criadoEm: hoje() });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={cliente ? "Editar cliente" : "Novo cliente"}
      onSubmit={() => {
        const id = acoes.salvarCliente({ ...f, nome: f.nome.trim() });
        onSalvo?.(id);
        onClose();
      }}
      footer={<Rodape onCancel={onClose} disabled={!f.nome.trim()} />}
    >
      <Field label="Nome">
        <Input value={f.nome} onChange={set("nome")} autoFocus required placeholder="Nome ou empresa" />
      </Field>
      <div className="grid gap-3.5 md:grid-cols-2">
        <Field label="Telefone / WhatsApp">
          <Input value={f.telefone} onChange={set("telefone")} inputMode="tel" placeholder="(31) 99999-0000" />
        </Field>
        <Field label="Bairro">
          <Input value={f.bairro} onChange={set("bairro")} />
        </Field>
      </div>
      <Field label="Endereço">
        <Input value={f.endereco} onChange={set("endereco")} placeholder="Rua, número, complemento" />
      </Field>
      <Field label="Observações">
        <Textarea value={f.obs} onChange={set("obs")} rows={2} placeholder="Preferências, melhor horário, quem indicou…" />
      </Field>
    </FormModal>
  );
}

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Campo de cliente com busca: digite para filtrar por nome, bairro ou telefone. Quando
 * nenhum cliente bate com a busca, aparece o botão "Adicionar", que abre o cadastro com
 * o nome já preenchido e seleciona o cliente novo ao salvar.
 */
export function ClienteSelect({ value, onChange, obrigatorio = true }: { value: string; onChange: (id: string) => void; obrigatorio?: boolean }) {
  const db = useDB();
  const clientes = [...db.clientes].sort((a, b) => a.nome.localeCompare(b.nome));
  const atual = clientes.find((c) => c.id === value);
  const nomeAtual = atual?.nome ?? "";

  const [texto, setTexto] = useState(nomeAtual);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const [novo, setNovo] = useState<string | null>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);
  const campoRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const listaId = useId();

  const termo = semAcento(busca.trim());
  const digitos = busca.replace(/\D/g, "");
  const achados = termo
    ? clientes.filter((c) => semAcento(c.nome).includes(termo) || semAcento(c.bairro ?? "").includes(termo) || (digitos.length >= 3 && (c.telefone ?? "").replace(/\D/g, "").includes(digitos)))
    : clientes;
  const opcoes: { id: string; nome: string; sub?: string }[] = [
    ...(!obrigatorio && !termo ? [{ id: "", nome: "Nenhum" }] : []),
    ...achados.map((c) => ({ id: c.id, nome: c.nome, sub: c.bairro || undefined })),
  ];

  // Mostra o nome do cliente escolhido sempre que a lista está fechada.
  useEffect(() => {
    if (!aberto) setTexto(nomeAtual);
  }, [aberto, nomeAtual]);

  // Formulário não envia sem cliente quando ele é obrigatório.
  useEffect(() => {
    inputRef.current?.setCustomValidity(obrigatorio && !value ? "Escolha o cliente" : "");
  }, [obrigatorio, value]);

  const abrir = () => {
    setBusca("");
    setAtivo(0);
    setAberto(true);
  };
  const escolher = (id: string) => {
    onChange(id);
    setAberto(false);
  };
  const adicionar = () => {
    setNovo(busca.trim());
    setAberto(false);
  };

  // Fecha ao tocar fora ou ao ir para outro campo; texto apagado limpa o cliente.
  useEffect(() => {
    if (!aberto) return;
    const dentro = (t: EventTarget | null) => t instanceof Node && (campoRef.current?.contains(t) || listaRef.current?.contains(t));
    const fechar = (e: Event) => {
      if (dentro(e.target)) return;
      if (!inputRef.current?.value.trim() && value) onChange("");
      setAberto(false);
    };
    document.addEventListener("pointerdown", fechar, true);
    document.addEventListener("focusin", fechar);
    return () => {
      document.removeEventListener("pointerdown", fechar, true);
      document.removeEventListener("focusin", fechar);
    };
  }, [aberto, value, onChange]);

  // A lista fica por cima de tudo (inclusive dentro de janelas) e abre para cima se faltar espaço embaixo.
  useLayoutEffect(() => {
    if (!aberto) return;
    const calcular = () => {
      const r = campoRef.current?.getBoundingClientRect();
      if (!r) return;
      const alturaVisivel = window.visualViewport?.height ?? window.innerHeight;
      const abaixo = alturaVisivel - r.bottom - 12;
      const acima = r.top - 12;
      const paraCima = abaixo < 220 && acima > abaixo;
      setPos(
        paraCima
          ? { left: r.left, width: r.width, bottom: window.innerHeight - r.top + 4, maxH: Math.min(300, acima) }
          : { left: r.left, width: r.width, top: r.bottom + 4, maxH: Math.min(300, abaixo) },
      );
    };
    calcular();
    window.addEventListener("scroll", calcular, true);
    window.addEventListener("resize", calcular);
    window.visualViewport?.addEventListener("resize", calcular);
    return () => {
      window.removeEventListener("scroll", calcular, true);
      window.removeEventListener("resize", calcular);
      window.visualViewport?.removeEventListener("resize", calcular);
    };
  }, [aberto]);

  // Mantém a opção marcada pelo teclado à vista.
  useEffect(() => {
    listaRef.current?.querySelector(`[data-indice="${ativo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ativo]);

  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) return abrir();
      const n = opcoes.length;
      if (n) setAtivo((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === "Enter" && aberto) {
      e.preventDefault();
      if (opcoes[ativo]) escolher(opcoes[ativo].id);
      else adicionar();
    } else if (e.key === "Escape" && aberto) {
      e.preventDefault();
      e.stopPropagation(); // fecha só a lista, não a janela em volta
      setAberto(false);
    }
  };

  const ativoId = aberto && opcoes[ativo] ? `${listaId}-${ativo}` : undefined;

  return (
    <>
      <div ref={campoRef} className="relative w-full min-w-0">
        <Input
          ref={inputRef}
          role="combobox"
          aria-expanded={aberto}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={ativoId}
          autoComplete="off"
          value={texto}
          placeholder={obrigatorio ? "Escolha o cliente" : "Nenhum"}
          required={obrigatorio}
          onFocus={(e) => {
            e.currentTarget.select(); // digitar já substitui o nome escolhido
            if (!aberto) abrir();
          }}
          onClick={() => !aberto && abrir()}
          onChange={(e) => {
            setTexto(e.target.value);
            setBusca(e.target.value);
            setAtivo(0);
            setAberto(true);
          }}
          onKeyDown={aoTeclar}
          className="truncate pr-9"
        />
        <ChevronDown size={16} strokeWidth={1.9} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
      </div>

      {aberto &&
        pos &&
        createPortal(
          <div
            ref={listaRef}
            onMouseDown={(e) => e.preventDefault()} // o campo continua com o foco
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
            className="fixed z-[60] flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-lg md:rounded-md"
          >
            {opcoes.length > 0 ? (
              <div id={listaId} role="listbox" aria-label="Clientes" className="overflow-y-auto overscroll-contain py-1">
                {opcoes.map((o, i) => (
                  <div
                    key={o.id || "nenhum"}
                    id={`${listaId}-${i}`}
                    data-indice={i}
                    role="option"
                    aria-selected={o.id === value}
                    onClick={() => escolher(o.id)}
                    onMouseMove={() => i !== ativo && setAtivo(i)}
                    className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2.5 text-[15px] md:py-2 ${i === ativo ? "bg-surface-muted" : ""} ${o.id === value ? "font-medium" : ""} ${o.id ? "" : "text-muted"}`}
                  >
                    <span className="truncate">{o.nome}</span>
                    {o.sub && <span className="shrink-0 text-[13px] text-muted">{o.sub}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <div id={listaId} role="listbox" aria-label="Clientes" className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="min-w-0 truncate text-[14px] text-muted">{termo ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}</span>
                <Button small onClick={adicionar} className="shrink-0">
                  Adicionar
                </Button>
              </div>
            )}
          </div>,
          document.body,
        )}

      {novo !== null && <ClienteModal open nomeInicial={novo} onClose={() => setNovo(null)} onSalvo={onChange} />}
    </>
  );
}

/* ---------- Plano de pagamento (novo pedido) ---------- */

export function PlanoFields({ plano, onChange, valor, sinalRecebido, onSinalRecebido }: { plano: PlanoPagamento; onChange: (p: PlanoPagamento) => void; valor: number; sinalRecebido: boolean; onSinalRecebido: (v: boolean) => void }) {
  const formas = useFormas();
  const sinal = (valor * plano.sinalPct) / 100;
  const resto = valor - sinal;
  return (
    <div className="flex flex-col gap-3.5 rounded-lg border border-line p-3.5">
      <div className="text-[15px] font-medium">Pagamento</div>
      <div className="grid gap-3.5 md:grid-cols-2">
        <Field label="Sinal (%)" hint={valor ? brl(sinal) : undefined}>
          <Input type="number" min={0} max={100} value={plano.sinalPct} onChange={(e) => onChange({ ...plano, sinalPct: Math.min(100, Math.max(0, Number(e.target.value))) })} />
        </Field>
        <Field label="Forma do sinal">
          <Select value={plano.formaSinal} onChange={(e) => onChange({ ...plano, formaSinal: e.target.value })} options={formas} />
        </Field>
      </div>
      {plano.sinalPct > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={sinalRecebido} onChange={(e) => onSinalRecebido(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Sinal já recebido hoje
        </label>
      )}
      {plano.sinalPct < 100 && (
        <div className="grid gap-3.5 md:grid-cols-3">
          <Field label="Restante" hint={valor ? brl(resto) : undefined}>
            <Select
              value={plano.restante}
              onChange={(e) => onChange({ ...plano, restante: e.target.value as PlanoPagamento["restante"] })}
              options={[
                { value: "entrega", label: "Na entrega" },
                { value: "parcelas", label: "Em parcelas mensais" },
              ]}
            />
          </Field>
          {plano.restante === "parcelas" && (
            <Field label="Parcelas" hint={valor ? `${plano.nParcelas}× ${brl(resto / Math.max(1, plano.nParcelas))}` : undefined}>
              <Input type="number" min={1} max={12} value={plano.nParcelas} onChange={(e) => onChange({ ...plano, nParcelas: Math.min(12, Math.max(1, Number(e.target.value))) })} />
            </Field>
          )}
          <Field label="Forma">
            <Select value={plano.formaRestante} onChange={(e) => onChange({ ...plano, formaRestante: e.target.value })} options={formas} />
          </Field>
        </div>
      )}
    </div>
  );
}

/* ---------- Registrar pagamento ---------- */

export function PagamentoModal({ parcela, onClose }: { parcela: Parcela; onClose: () => void }) {
  const acoes = useAcoes();
  const formas = useFormas();
  const [data, setData] = useState(hoje());
  const [forma, setForma] = useState(formas.includes(parcela.forma) ? parcela.forma : formas[0]);
  const [valor, setValor] = useState(numStr(parcela.valor));
  const v = parseNum(valor);
  return (
    <FormModal
      open
      onClose={onClose}
      title="Registrar pagamento"
      sub={`${parcela.descricao} · ${brl(parcela.valor)}`}
      onSubmit={() => {
        acoes.registrarPagamento(parcela.id, data, forma, v);
        onClose();
      }}
      footer={<Rodape onCancel={onClose} salvar="Registrar" disabled={v <= 0 || v > parcela.valor + 0.001} />}
    >
      <Field label="Valor recebido (R$)" hint={v > 0 && v < parcela.valor ? `Faltam ${brl(parcela.valor - v)}, que ficam como nova parcela pendente.` : undefined}>
        <Input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" autoFocus />
      </Field>
      <div className="grid gap-3.5 md:grid-cols-2">
        <Field label="Data">
          <Input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </Field>
        <Field label="Forma">
          <Select value={forma} onChange={(e) => setForma(e.target.value)} options={formas} />
        </Field>
      </div>
    </FormModal>
  );
}

/* ---------- Parcela (adicionar / editar) ---------- */

export function ParcelaModal({ pedidoId, parcela, onClose }: { pedidoId: string; parcela?: Parcela; onClose: () => void }) {
  const [excluir, setExcluir] = useState(false);
  const acoes = useAcoes();
  const formas = useFormas();
  const [descricao, setDescricao] = useState(parcela?.descricao ?? "Parcela");
  const [valor, setValor] = useState(parcela ? numStr(parcela.valor) : "");
  const [naEntrega, setNaEntrega] = useState(parcela ? parcela.vencimento == null : false);
  const [venc, setVenc] = useState(parcela?.vencimento ?? hoje());
  const [forma, setForma] = useState(parcela?.forma ?? formas[0]);
  const v = parseNum(valor);
  return (
    <FormModal
      open
      onClose={onClose}
      title={parcela ? "Editar parcela" : "Nova parcela"}
      onSubmit={() => {
        acoes.salvarParcela({ id: parcela?.id, pedidoId, descricao, valor: v, vencimento: naEntrega ? null : venc, forma, recebidoEm: parcela?.recebidoEm });
        onClose();
      }}
      footer={
        <Rodape
          onCancel={onClose}
          disabled={v <= 0 || !descricao.trim()}
          extra={
            parcela && (
              <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                Excluir
              </Button>
            )
          }
        />
      }
    >
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir parcela?"
        onConfirm={() => {
          if (parcela) acoes.excluirParcela(parcela.id);
          onClose();
        }}
      />
      <Field label="Descrição">
        <Input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Sinal, Parcela 2 de 3, Pagamento final…" />
      </Field>
      <div className="grid gap-3.5 md:grid-cols-2">
        <Field label="Valor (R$)">
          <Input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" autoFocus={!parcela} />
        </Field>
        <Field label="Forma">
          <Select value={forma} onChange={(e) => setForma(e.target.value)} options={formas} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={naEntrega} onChange={(e) => setNaEntrega(e.target.checked)} className="size-4 accent-[var(--accent)]" />
        Paga na entrega
      </label>
      {!naEntrega && (
        <Field label="Vencimento">
          <Input type="date" value={venc} onChange={(e) => setVenc(e.target.value)} required />
        </Field>
      )}
    </FormModal>
  );
}

/* ---------- Compromisso ---------- */

export function CompromissoModal({ compromisso, data, preset, onClose }: { compromisso?: Compromisso; data?: string; preset?: Partial<Compromisso>; onClose: () => void }) {
  const acoes = useAcoes();
  const db = useDB();
  const [f, setF] = useState<Omit<Compromisso, "id"> & { id?: string }>(
    () => compromisso ?? { tipo: "Medição", data: data ?? hoje(), hora: "09:00", titulo: "", clienteId: "", pedidoId: "", endereco: "", obs: "", ...preset },
  );
  const [excluir, setExcluir] = useState(false);
  const pedidosCliente = db.pedidos.filter((p) => p.clienteId === f.clienteId && !p.entregueEm);
  const setCliente = (id: string) => {
    const c = db.clientes.find((x) => x.id === id);
    setF({ ...f, clienteId: id, pedidoId: "", endereco: f.endereco || c?.endereco || "" });
  };
  return (
    <>
      <FormModal
        open
        onClose={onClose}
        title={compromisso ? "Editar compromisso" : "Novo compromisso"}
        onSubmit={() => {
          acoes.salvarCompromisso({ ...f, titulo: f.titulo.trim() || f.tipo, clienteId: f.clienteId || undefined, pedidoId: f.pedidoId || undefined });
          onClose();
        }}
        footer={
          <Rodape
            onCancel={onClose}
            extra={
              compromisso && (
                <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                  Excluir
                </Button>
              )
            }
          />
        }
      >
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-soft p-1">
          {(["Medição", "Visita", "Instalação"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setF({ ...f, tipo: t })}
              className={`rounded-md py-1.5 text-[13px] font-medium ${f.tipo === t ? "bg-surface text-ink shadow-[0_1px_0_var(--line)]" : "text-muted"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label="Data">
            <Input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} required />
          </Field>
          <Field label="Hora">
            <Input type="time" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />
          </Field>
        </div>
        <Field label="Cliente">
          <ClienteSelect value={f.clienteId ?? ""} onChange={setCliente} obrigatorio={false} />
        </Field>
        {pedidosCliente.length > 0 && (
          <Field label="Pedido">
            <Select value={f.pedidoId ?? ""} onChange={(e) => setF({ ...f, pedidoId: e.target.value })} options={[{ value: "", label: "Nenhum" }, ...pedidosCliente.map((p) => ({ value: p.id, label: p.titulo }))]} />
          </Field>
        )}
        <Field label="Título">
          <Input value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder={`Ex.: ${f.tipo === "Medição" ? "Cozinha" : f.tipo === "Visita" ? "Mostrar amostras" : "Guarda-roupa"}`} />
        </Field>
        <Field label="Endereço">
          <Input value={f.endereco} onChange={(e) => setF({ ...f, endereco: e.target.value })} />
        </Field>
        <Field label="Observações">
          <Textarea value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} rows={2} />
        </Field>
      </FormModal>
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir compromisso?"
        onConfirm={() => {
          if (compromisso) acoes.excluirCompromisso(compromisso.id);
          onClose();
        }}
      />
    </>
  );
}

/* ---------- Despesa ---------- */

export const CATEGORIAS_DESPESA = ["Material", "Aluguel", "Energia", "Água", "Internet e telefone", "Combustível", "Ferramentas", "Manutenção", "Salários", "Impostos", "Outros"];

export function DespesaModal({ despesa, onClose }: { despesa?: Despesa; onClose: () => void }) {
  const acoes = useAcoes();
  const formas = useFormas();
  const [f, setF] = useState(() => ({
    descricao: despesa?.descricao ?? "",
    detalhe: despesa?.detalhe ?? "",
    categoria: despesa?.categoria ?? "Material",
    forma: despesa?.forma ?? formas[0],
    valor: despesa ? numStr(despesa.valor) : "",
    vencimento: despesa?.vencimento ?? hoje(),
    pago: despesa ? !!despesa.pagoEm : true,
  }));
  const [excluir, setExcluir] = useState(false);
  const v = parseNum(f.valor);
  const formasTodas = despesa && !formas.includes(despesa.forma) ? [...formas, despesa.forma] : formas;
  return (
    <>
      <FormModal
        open
        onClose={onClose}
        title={despesa ? "Editar despesa" : "Nova despesa"}
        onSubmit={() => {
          acoes.salvarDespesa({
            id: despesa?.id,
            descricao: f.descricao.trim(),
            detalhe: f.detalhe,
            categoria: f.categoria,
            forma: f.forma,
            valor: v,
            vencimento: f.vencimento,
            pagoEm: f.pago ? (despesa?.pagoEm ?? (f.vencimento <= hoje() ? f.vencimento : hoje())) : undefined,
            compraId: despesa?.compraId,
          });
          onClose();
        }}
        footer={
          <Rodape
            onCancel={onClose}
            disabled={!f.descricao.trim() || v <= 0}
            extra={
              despesa &&
              !despesa.compraId && (
                <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                  Excluir
                </Button>
              )
            }
          />
        }
      >
        <Field label="Descrição">
          <Input value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} placeholder="Ex.: Conta de luz, Aluguel" autoFocus={!despesa} />
        </Field>
        <Field label="Detalhe">
          <Input value={f.detalhe} onChange={(e) => setF({ ...f, detalhe: e.target.value })} placeholder="Opcional" />
        </Field>
        <div className="grid gap-3.5 md:grid-cols-2">
          <Field label="Valor (R$)">
            <Input value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} inputMode="decimal" />
          </Field>
          <Field label="Categoria">
            <Select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })} options={CATEGORIAS_DESPESA} />
          </Field>
          <Field label="Vencimento">
            <Input type="date" value={f.vencimento} onChange={(e) => setF({ ...f, vencimento: e.target.value })} required />
          </Field>
          <Field label="Forma">
            <Select value={f.forma} onChange={(e) => setF({ ...f, forma: e.target.value })} options={formasTodas} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.pago} onChange={(e) => setF({ ...f, pago: e.target.checked })} className="size-4 accent-[var(--accent)]" />
          Já está paga
        </label>
      </FormModal>
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir despesa?"
        onConfirm={() => {
          if (despesa) acoes.excluirDespesa(despesa.id);
          onClose();
        }}
      />
    </>
  );
}

/* ---------- Material ---------- */

export const CATEGORIAS_MATERIAL: CategoriaMaterial[] = ["Chapas", "Ferragens", "Acabamentos", "Outros"];

export function MaterialModal({ material, onClose }: { material?: Material; onClose: () => void }) {
  const acoes = useAcoes();
  const [f, setF] = useState(() => ({
    nome: material?.nome ?? "",
    detalhe: material?.detalhe ?? "",
    categoria: material?.categoria ?? ("Chapas" as CategoriaMaterial),
    un: material?.un ?? "un.",
    qtd: material ? numStr(material.qtd) : "0",
    minimo: material ? numStr(material.minimo) : "0",
    custo: material ? numStr(material.custo) : "",
  }));
  const [excluir, setExcluir] = useState(false);
  return (
    <>
      <FormModal
        open
        onClose={onClose}
        title={material ? "Editar material" : "Novo material"}
        onSubmit={() => {
          acoes.salvarMaterial({
            id: material?.id,
            nome: f.nome.trim(),
            detalhe: f.detalhe,
            categoria: f.categoria,
            un: f.un.trim() || "un.",
            qtd: material ? material.qtd : parseNum(f.qtd),
            minimo: parseNum(f.minimo),
            custo: parseNum(f.custo),
          });
          onClose();
        }}
        footer={
          <Rodape
            onCancel={onClose}
            disabled={!f.nome.trim()}
            extra={
              material && (
                <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                  Excluir
                </Button>
              )
            }
          />
        }
      >
        <Field label="Nome">
          <Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} placeholder="Ex.: MDF branco 18 mm" autoFocus={!material} />
        </Field>
        <Field label="Detalhe">
          <Input value={f.detalhe} onChange={(e) => setF({ ...f, detalhe: e.target.value })} placeholder="Ex.: Chapa 2,75 × 1,85 m" />
        </Field>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label="Categoria">
            <Select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value as CategoriaMaterial })} options={CATEGORIAS_MATERIAL} />
          </Field>
          <Field label="Unidade">
            <Input value={f.un} onChange={(e) => setF({ ...f, un: e.target.value })} placeholder="chapas, pares, un." />
          </Field>
          {!material && (
            <Field label="Quantidade atual">
              <Input value={f.qtd} onChange={(e) => setF({ ...f, qtd: e.target.value })} inputMode="decimal" />
            </Field>
          )}
          <Field label="Estoque mínimo">
            <Input value={f.minimo} onChange={(e) => setF({ ...f, minimo: e.target.value })} inputMode="decimal" />
          </Field>
          <Field label="Custo por unidade (R$)">
            <Input value={f.custo} onChange={(e) => setF({ ...f, custo: e.target.value })} inputMode="decimal" />
          </Field>
        </div>
        {material && <p className="text-xs text-subtle">A quantidade muda por movimentação (entrada, uso, perda ou contagem).</p>}
      </FormModal>
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir material?"
        onConfirm={() => {
          if (material) acoes.excluirMaterial(material.id);
          onClose();
        }}
      >
        O histórico de movimentações continua guardado.
      </Confirmar>
    </>
  );
}

/* ---------- Movimentação de estoque ---------- */

export function MovimentacaoModal({ materialId, pedidoId: pedidoInicial, onClose }: { materialId?: string; pedidoId?: string; onClose: () => void }) {
  const acoes = useAcoes();
  const db = useDB();
  const [mid, setMid] = useState(materialId ?? db.materiais[0]?.id ?? "");
  const [tipo, setTipo] = useState<TipoMov>("Uso");
  const [qtd, setQtd] = useState("");
  const [pedidoId, setPedidoId] = useState(pedidoInicial ?? "");
  const [obs, setObs] = useState("");
  const m = db.materiais.find((x) => x.id === mid);
  const q = parseNum(qtd);
  const abertos = db.pedidos.filter((p) => !p.entregueEm).sort((a, b) => b.numero - a.numero);
  const textos: Record<TipoMov, string> = { Uso: "Usado em pedido", Entrada: "Entrada", Perda: "Perda", Ajuste: "Contagem" };
  const invalido = !m || (tipo === "Ajuste" ? q < 0 || qtd.trim() === "" : q <= 0) || ((tipo === "Uso" || tipo === "Perda") && m && q > m.qtd);
  return (
    <FormModal
      open
      onClose={onClose}
      title="Registrar movimentação"
      sub={m ? `${m.nome} · ${numStr(m.qtd)} ${m.un} hoje` : undefined}
      onSubmit={() => {
        if (!m) return;
        if (tipo === "Ajuste") acoes.ajustarEstoque(m.id, q, obs);
        else acoes.movimentar(m.id, tipo, tipo === "Entrada" ? q : -q, { pedidoId: tipo === "Uso" && pedidoId ? pedidoId : undefined, obs });
        onClose();
      }}
      footer={<Rodape onCancel={onClose} salvar="Registrar" disabled={invalido} />}
    >
      {!materialId && (
        <Field label="Material">
          <Select value={mid} onChange={(e) => setMid(e.target.value)} options={db.materiais.map((x) => ({ value: x.id, label: x.nome }))} />
        </Field>
      )}
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-gray-soft p-1">
        {(Object.keys(textos) as TipoMov[]).map((t) => (
          <button key={t} type="button" onClick={() => setTipo(t)} className={`rounded-md py-1.5 text-[13px] font-medium ${tipo === t ? "bg-surface text-ink shadow-[0_1px_0_var(--line)]" : "text-muted"}`}>
            {t === "Uso" ? "Uso" : textos[t]}
          </button>
        ))}
      </div>
      <Field
        label={tipo === "Ajuste" ? `Quantidade contada (${m?.un ?? ""})` : `Quantidade (${m?.un ?? ""})`}
        hint={(tipo === "Uso" || tipo === "Perda") && m && q > m.qtd ? `Só tem ${numStr(m.qtd)} ${m.un} em estoque.` : tipo === "Ajuste" ? "O estoque passa a ser exatamente esse número." : undefined}
      >
        <Input value={qtd} onChange={(e) => setQtd(e.target.value)} inputMode="decimal" autoFocus />
      </Field>
      {tipo === "Uso" && (
        <Field label="Pedido">
          <Select value={pedidoId} onChange={(e) => setPedidoId(e.target.value)} options={[{ value: "", label: "Sem pedido" }, ...abertos.map((p) => ({ value: p.id, label: `${String(p.numero).padStart(3, "0")} · ${p.titulo}` }))]} />
        </Field>
      )}
      <Field label="Observação">
        <Input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Opcional" />
      </Field>
    </FormModal>
  );
}

/* ---------- Fornecedor ---------- */

export function FornecedorModal({ fornecedor, onClose, onSalvo }: { fornecedor?: Fornecedor; onClose: () => void; onSalvo?: (id: string) => void }) {
  const acoes = useAcoes();
  const [f, setF] = useState(() => fornecedor ?? { nome: "", telefone: "", contato: "", obs: "" });
  const [excluir, setExcluir] = useState(false);
  return (
    <>
      <FormModal
        open
        onClose={onClose}
        title={fornecedor ? "Editar fornecedor" : "Novo fornecedor"}
        onSubmit={() => {
          const id = acoes.salvarFornecedor({ ...f, nome: f.nome.trim() });
          onSalvo?.(id);
          onClose();
        }}
        footer={
          <Rodape
            onCancel={onClose}
            disabled={!f.nome.trim()}
            extra={
              fornecedor && (
                <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                  Excluir
                </Button>
              )
            }
          />
        }
      >
        <Field label="Nome">
          <Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} autoFocus={!fornecedor} />
        </Field>
        <div className="grid gap-3.5 md:grid-cols-2">
          <Field label="Telefone / WhatsApp">
            <Input value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} inputMode="tel" />
          </Field>
          <Field label="Contato">
            <Input value={f.contato} onChange={(e) => setF({ ...f, contato: e.target.value })} placeholder="Com quem falar" />
          </Field>
        </div>
        <Field label="Observações">
          <Textarea value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} rows={2} />
        </Field>
      </FormModal>
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir fornecedor?"
        onConfirm={() => {
          if (fornecedor) acoes.excluirFornecedor(fornecedor.id);
          onClose();
        }}
      />
    </>
  );
}
