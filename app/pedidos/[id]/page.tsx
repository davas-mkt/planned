"use client";

import { HistoricoDoItem } from "@/components/Historico";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Button,
  Card,
  CardHead,
  Field,
  Info,
  Input,
  LinkButton,
  Modal,
  PageHeader,
  Pill,
  SmallButton,
  Textarea,
} from "@/components/ui";
import {
  CompromissoModal,
  Confirmar,
  MovimentacaoModal,
  PagamentoModal,
  ParcelaModal,
} from "@/components/forms";
import { NaoEncontrado } from "@/components/NaoEncontrado";
import { useAcoes, useDB, useVePagamentos } from "@/lib/store";
import {
  brl,
  fmtData,
  fmtDataCompleta,
  fmtDiaSemana,
  hoje,
  linkWhatsApp,
  numStr,
  parseNum,
  pct,
} from "@/lib/format";
import {
  dataPrevistaParcela,
  etapaFinal,
  etapaTone,
  margem,
  numeroFmt,
  parcelasDoPedido,
  parcelaTone,
  pedidoAtrasado,
  situacaoParcela,
  textoEntrega,
  tipoTone,
} from "@/lib/regras";
import { textoWhatsAppCobranca, textoWhatsAppPedido } from "@/lib/textos";
import type { Parcela, Pedido } from "@/lib/types";

type ModalTipo =
  | { t: "pagar"; p: Parcela }
  | { t: "parcela"; p?: Parcela }
  | { t: "editar" }
  | { t: "excluir" }
  | { t: "material" }
  | { t: "agenda" }
  | null;

export default function PedidoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const [modal, setModal] = useState<ModalTipo>(null);
  const vePagamentos = useVePagamentos();

  const p = db.pedidos.find((x) => x.id === id);
  if (!p) return <NaoEncontrado oque="Pedido" voltar="/pedidos" />;
  const cfg = db.config;
  const T = hoje();
  const c = db.clientes.find((x) => x.id === p.clienteId);
  const etapas = cfg.etapas;
  const idx = etapas.indexOf(p.etapa);
  const proxima = idx >= 0 && idx < etapas.length - 1 ? etapas[idx + 1] : null;
  const parcelas = parcelasDoPedido(db, p.id).sort((a, b) =>
    dataPrevistaParcela(a, db).localeCompare(dataPrevistaParcela(b, db)),
  );
  const recebido = parcelas
    .filter((x) => x.recebidoEm)
    .reduce((s, x) => s + x.valor, 0);
  const totalParcelas = parcelas.reduce((s, x) => s + x.valor, 0);
  const movs = db.movimentacoes
    .filter((m) => m.pedidoId === p.id)
    .sort((a, b) => b.data.localeCompare(a.data));
  const custoMateriais = movs.reduce(
    (s, m) =>
      s +
      -m.qtd * (db.materiais.find((x) => x.id === m.materialId)?.custo ?? 0),
    0,
  );
  const compromissos = db.compromissos
    .filter((x) => x.pedidoId === p.id)
    .sort((a, b) => a.data.localeCompare(b.data));
  const orc = p.orcamentoId
    ? db.orcamentos.find((o) => o.id === p.orcamentoId)
    : undefined;
  const atrasado = pedidoAtrasado(p, cfg, T);

  return (
    <>
      <PageHeader
        back
        backHref="/pedidos"
        backLabel="Pedidos"
        title={p.titulo}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            Pedido {numeroFmt(p.numero)} ·{" "}
            {c ? (
              <Link
                href={`/clientes/${c.id}`}
                className="underline-offset-2 hover:underline"
              >
                {c.nome}
              </Link>
            ) : (
              "Cliente removido"
            )}
            <Pill tone={etapaTone(p.etapa, cfg)}>{p.etapa}</Pill>
          </span>
        }
        actions={
          <>
            {proxima && (
              <Button
                icon={proxima === etapaFinal(cfg) ? Check : ArrowRight}
                onClick={() => acoes.mudarEtapa(p.id, proxima)}
              >
                {proxima === etapaFinal(cfg)
                  ? "Marcar como entregue"
                  : `Passar para ${proxima.toLowerCase()}`}
              </Button>
            )}
            {c && (
              <Button
                variant="secondary"
                icon={MessageCircle}
                href={linkWhatsApp(c.telefone, textoWhatsAppPedido(p, c, cfg))}
                external
              >
                Avisar cliente
              </Button>
            )}
          </>
        }
      />

      {/* Etapas */}
      <Card pad={false} className="scrollbar-none overflow-x-auto">
        <ol className="flex min-w-max">
          {etapas.map((e, i) => {
            const feita = i < idx;
            const atual = i === idx;
            return (
              <li key={e} className="flex-1">
                <button
                  type="button"
                  onClick={() => acoes.mudarEtapa(p.id, e)}
                  className={`flex w-full items-center gap-2.5 px-4 py-3.5 text-left text-sm md:px-5 ${i ? "border-l border-line" : ""} ${atual ? "bg-surface-muted font-medium" : "hover:bg-surface-muted"}`}
                  aria-current={atual ? "step" : undefined}
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                      feita
                        ? "bg-green text-white"
                        : atual
                          ? "bg-btn text-btn-text"
                          : "border border-line text-muted"
                    }`}
                  >
                    {feita ? <Check size={14} /> : i + 1}
                  </span>
                  <span className={feita || atual ? "" : "text-muted"}>
                    {e}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {vePagamentos && (
            <Card>
              <CardHead
                title="Pagamentos"
                sub={`${brl(recebido)} recebido de ${brl(p.valor)}`}
                action={
                  <LinkButton onClick={() => setModal({ t: "parcela" })}>
                    <span className="inline-flex items-center gap-1">
                      <Plus size={14} /> Parcela
                    </span>
                  </LinkButton>
                }
              />
              <div className="mb-3 h-2 rounded bg-track">
                <div
                  className="h-2 rounded bg-green"
                  style={{
                    width: `${Math.min(100, p.valor ? (recebido / p.valor) * 100 : 0)}%`,
                  }}
                />
              </div>
              {Math.abs(totalParcelas - p.valor) > 0.01 && (
                <p className="mb-2 rounded-md bg-accent-soft px-3 py-2 text-[13px] text-accent">
                  As parcelas somam {brl(totalParcelas)}, mas o pedido vale{" "}
                  {brl(p.valor)}.
                </p>
              )}
              {parcelas.length === 0 && (
                <p className="border-t border-line py-3 text-sm text-muted">
                  Nenhuma parcela cadastrada.
                </p>
              )}
              {parcelas.map((x) => {
                const s = situacaoParcela(x, db, T);
                return (
                  <div
                    key={x.id}
                    className="flex flex-wrap items-center gap-3 border-t border-line py-3"
                  >
                    <button
                      type="button"
                      onClick={() => setModal({ t: "parcela", p: x })}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="text-[15px] font-medium">
                        {x.descricao}
                      </div>
                      <div className="text-[13px] text-muted">
                        {x.forma} ·{" "}
                        {x.recebidoEm
                          ? `recebido ${fmtData(x.recebidoEm)}`
                          : x.vencimento
                            ? `vence ${fmtData(x.vencimento)}`
                            : "na entrega"}
                      </div>
                    </button>
                    <span className="text-[15px] font-medium">
                      {brl(x.valor)}
                    </span>
                    <Pill tone={parcelaTone[s]}>{s}</Pill>
                    {x.recebidoEm ? (
                      <SmallButton
                        onClick={() => acoes.desfazerPagamento(x.id)}
                      >
                        Desfazer
                      </SmallButton>
                    ) : (
                      <div className="flex gap-1.5">
                        {s === "Vencido" && c && (
                          <a
                            href={linkWhatsApp(
                              c.telefone,
                              textoWhatsAppCobranca(x, p, c, cfg),
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md border border-line px-3 py-1.5 text-[13px] font-medium text-green hover:bg-surface-muted"
                          >
                            Cobrar
                          </a>
                        )}
                        <SmallButton
                          tone="accent"
                          onClick={() => setModal({ t: "pagar", p: x })}
                        >
                          Registrar
                        </SmallButton>
                      </div>
                    )}
                  </div>
                );
              })}
            </Card>
          )}

          <Card>
            <CardHead
              title="Material usado"
              sub={
                movs.length
                  ? `${brl(custoMateriais)} em material do estoque`
                  : "Dê baixa no estoque conforme usar"
              }
              action={
                <LinkButton onClick={() => setModal({ t: "material" })}>
                  Registrar uso
                </LinkButton>
              }
            />
            {movs.length === 0 && (
              <p className="border-t border-line py-3 text-sm text-muted">
                Nenhum material lançado.
              </p>
            )}
            {movs.map((m) => {
              const mat = db.materiais.find((x) => x.id === m.materialId);
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 border-t border-line py-2.5 text-[15px]"
                >
                  <span className="w-12 text-sm text-muted">
                    {fmtData(m.data)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {mat?.nome ?? "Material removido"}
                  </span>
                  <span className="text-sm text-muted">
                    {numStr(-m.qtd)} {mat?.un}
                  </span>
                </div>
              );
            })}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHead
              title="Dados do pedido"
              action={
                <LinkButton onClick={() => setModal({ t: "editar" })}>
                  Editar
                </LinkButton>
              }
            />
            <Info label="Entrega">
              <span className={atrasado ? "font-medium text-red" : ""}>
                {textoEntrega(p, cfg, fmtDiaSemana, T)}
              </span>
            </Info>
            <Info label="Valor">{brl(p.valor)}</Info>
            {p.custoPrevisto > 0 && (
              <Info label="Custo previsto">
                {brl(p.custoPrevisto)} · margem{" "}
                {pct(margem(p.valor, p.custoPrevisto))}
              </Info>
            )}
            <Info label="Criado em">{fmtDataCompleta(p.criadoEm)}</Info>
            {orc && (
              <Info label="Orçamento">
                <Link href={`/orcamentos/${orc.id}`} className="text-accent">
                  Nº {numeroFmt(orc.numero)}
                </Link>
              </Info>
            )}
            {c && <Info label="Telefone">{c.telefone || "—"}</Info>}
            {c?.endereco && <Info label="Endereço">{c.endereco}</Info>}
            {p.descricao && <Info label="Descrição">{p.descricao}</Info>}
            {p.obs && <Info label="Observações">{p.obs}</Info>}
          </Card>

          <Card>
            <CardHead
              title="Agenda"
              action={
                <LinkButton onClick={() => setModal({ t: "agenda" })}>
                  <span className="inline-flex items-center gap-1">
                    <CalendarPlus size={14} /> Agendar
                  </span>
                </LinkButton>
              }
            />
            {compromissos.length === 0 && (
              <p className="border-t border-line py-3 text-sm text-muted">
                Nada agendado para este pedido.
              </p>
            )}
            {compromissos.map((x) => (
              <div
                key={x.id}
                className="flex items-center gap-3 border-t border-line py-2.5"
              >
                <div className="flex-1">
                  <div className="text-[15px] font-medium">
                    {fmtDiaSemana(x.data)} · {x.hora}
                  </div>
                  <div className="text-[13px] text-muted">{x.titulo}</div>
                </div>
                <Pill tone={tipoTone[x.tipo]}>{x.tipo}</Pill>
              </div>
            ))}
          </Card>

          <HistoricoDoItem tabela="pedidos" id={p.id} />

          {vePagamentos && (
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => setModal({ t: "excluir" })}
            >
              Excluir pedido
            </Button>
          )}
        </div>
      </div>

      {modal?.t === "pagar" && (
        <PagamentoModal parcela={modal.p} onClose={() => setModal(null)} />
      )}
      {modal?.t === "parcela" && (
        <ParcelaModal
          pedidoId={p.id}
          parcela={modal.p}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.t === "editar" && (
        <EditarPedido pedido={p} onClose={() => setModal(null)} />
      )}
      {modal?.t === "material" && (
        <MovimentacaoModal pedidoId={p.id} onClose={() => setModal(null)} />
      )}
      {modal?.t === "agenda" && (
        <CompromissoModal
          preset={{
            tipo: "Instalação",
            clienteId: p.clienteId,
            pedidoId: p.id,
            titulo: p.titulo,
            endereco: c?.endereco ?? "",
            data: p.entrega,
          }}
          onClose={() => setModal(null)}
        />
      )}
      <Confirmar
        open={modal?.t === "excluir"}
        onClose={() => setModal(null)}
        title="Excluir pedido?"
        onConfirm={() => {
          acoes.excluirPedido(p.id);
          router.push("/pedidos");
        }}
      >
        As parcelas deste pedido também serão excluídas. Se veio de um
        orçamento, ele volta para “Enviado”.
      </Confirmar>
    </>
  );
}

function EditarPedido({
  pedido,
  onClose,
}: {
  pedido: Pedido;
  onClose: () => void;
}) {
  const acoes = useAcoes();
  const [f, setF] = useState({
    titulo: pedido.titulo,
    descricao: pedido.descricao,
    valor: numStr(pedido.valor),
    custo: numStr(pedido.custoPrevisto),
    entrega: pedido.entrega,
    obs: pedido.obs,
  });
  const v = parseNum(f.valor);
  return (
    <Modal
      open
      onClose={onClose}
      title="Editar pedido"
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            icon={null}
            disabled={!f.titulo.trim() || v <= 0}
            onClick={() => {
              acoes.salvarPedido({
                ...pedido,
                titulo: f.titulo.trim(),
                descricao: f.descricao,
                valor: v,
                custoPrevisto: parseNum(f.custo),
                entrega: f.entrega,
                obs: f.obs,
              });
              onClose();
            }}
          >
            Salvar
          </Button>
        </>
      }
    >
      <Field label="Móvel">
        <Input
          value={f.titulo}
          onChange={(e) => setF({ ...f, titulo: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Valor (R$)">
          <Input
            value={f.valor}
            onChange={(e) => setF({ ...f, valor: e.target.value })}
            inputMode="decimal"
          />
        </Field>
        <Field label="Custo previsto (R$)">
          <Input
            value={f.custo}
            onChange={(e) => setF({ ...f, custo: e.target.value })}
            inputMode="decimal"
          />
        </Field>
      </div>
      <Field label="Entrega prevista">
        <Input
          type="date"
          value={f.entrega}
          onChange={(e) => setF({ ...f, entrega: e.target.value })}
        />
      </Field>
      <Field label="Descrição">
        <Textarea
          value={f.descricao}
          onChange={(e) => setF({ ...f, descricao: e.target.value })}
        />
      </Field>
      <Field label="Observações">
        <Textarea
          value={f.obs}
          onChange={(e) => setF({ ...f, obs: e.target.value })}
          rows={2}
        />
      </Field>
    </Modal>
  );
}
