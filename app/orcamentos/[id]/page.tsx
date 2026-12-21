"use client";

import { HistoricoDoItem } from "@/components/Historico";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Copy, FileDown, MessageCircle, Pencil, RotateCcw, Send, Trash2, X } from "lucide-react";
import { Button, Card, CardHead, Field, Info, Input, Modal, PageHeader, Pill, Select } from "@/components/ui";
import { Confirmar, PlanoFields } from "@/components/forms";
import { NaoEncontrado } from "@/components/NaoEncontrado";
import { useAcoes, useDB } from "@/lib/store";
import { addDias, brl, fmtDataCompleta, hoje, linkWhatsApp, numStr, pct } from "@/lib/format";
import { custoOrcamento, margem, MOTIVOS_RECUSA, numeroFmt, orcamentoTone, orcamentoVencendo, validadeOrcamento, type PlanoPagamento } from "@/lib/regras";
import { textoWhatsAppOrcamento } from "@/lib/textos";
import type { Orcamento } from "@/lib/types";

export default function OrcamentoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const [modal, setModal] = useState<"aprovar" | "recusar" | "excluir" | null>(null);

  const o = db.orcamentos.find((x) => x.id === id);
  if (!o) return <NaoEncontrado oque="Orçamento" voltar="/orcamentos" />;
  const c = db.clientes.find((x) => x.id === o.clienteId);
  const custo = custoOrcamento(o);
  const val = validadeOrcamento(o);
  const pedido = o.pedidoId ? db.pedidos.find((p) => p.id === o.pedidoId) : undefined;
  const wa = c ? linkWhatsApp(c.telefone, textoWhatsAppOrcamento(o, c, db.config)) : undefined;

  return (
    <>
      <PageHeader
        back
        backHref="/orcamentos"
        backLabel="Orçamentos"
        title={o.titulo}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            Orçamento {numeroFmt(o.numero)} · {c ? <Link href={`/clientes/${c.id}`} className="underline-offset-2 hover:underline">{c.nome}</Link> : "Cliente removido"}
            <Pill tone={orcamentoTone[o.situacao]}>{o.situacao}</Pill>
          </span>
        }
        actions={
          <>
            {o.situacao === "Enviado" && (
              <>
                <Button icon={Check} onClick={() => setModal("aprovar")}>
                  Cliente aprovou
                </Button>
                <Button variant="secondary" icon={X} onClick={() => setModal("recusar")}>
                  Recusou
                </Button>
              </>
            )}
            {o.situacao === "Rascunho" && (
              <Button icon={Send} href={`/orcamentos/${o.id}/pdf`} onClick={() => acoes.marcarEnviado(o.id)}>
                Enviar ao cliente
              </Button>
            )}
            {o.situacao === "Aprovado" && pedido && (
              <Button icon={null} href={`/pedidos/${pedido.id}`}>
                Ver pedido {numeroFmt(pedido.numero)}
              </Button>
            )}
            {o.situacao === "Recusado" && (
              <Button variant="secondary" icon={RotateCcw} onClick={() => acoes.reabrirOrcamento(o.id)}>
                Reabrir
              </Button>
            )}
            <Button variant="secondary" icon={FileDown} href={`/orcamentos/${o.id}/pdf`}>
              PDF
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="O que o cliente vê" sub="Texto do PDF" action={o.situacao !== "Aprovado" ? <EditarLink id={o.id} /> : undefined} />
            <p className="border-t border-line pt-3 text-[15px] whitespace-pre-line">{o.descricao || <span className="text-muted">Sem descrição.</span>}</p>
            <div className="pt-3">
              <Info label="Valor">{brl(o.valor)}</Info>
              <Info label="Prazo de entrega">{o.prazoDias} dias após a aprovação</Info>
              <Info label="Pagamento">{o.condicoes}</Info>
              <Info label="Validade">{val ? `${fmtDataCompleta(val)}${orcamentoVencendo(o) ? " · vence logo" : ""}` : `${o.validadeDias} dias após o envio`}</Info>
            </div>
          </Card>

          <Card>
            <CardHead title="Materiais e custos" sub="Só para você" />
            {o.itens.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum item.</p>}
            {o.itens.map((i) => (
              <div key={i.id} className="flex items-center gap-3 border-t border-line py-2.5 text-[15px]">
                <span className="min-w-0 flex-1 truncate">{i.descricao}</span>
                <span className="text-sm text-muted">
                  {numStr(i.qtd)} {i.un} × {brl(i.custoUnit)}
                </span>
                <span className="w-[90px] text-right font-medium">{brl(i.qtd * i.custoUnit)}</span>
              </div>
            ))}
            {o.outrosCustos > 0 && (
              <div className="flex items-center gap-3 border-t border-line py-2.5 text-[15px]">
                <span className="flex-1">Outros custos</span>
                <span className="w-[90px] text-right font-medium">{brl(o.outrosCustos)}</span>
              </div>
            )}
            <div className="flex items-center gap-3 border-t border-line pt-3 text-[15px] font-medium">
              <span className="flex-1">Custo total</span>
              <span>{brl(custo)}</span>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Resumo" />
            <Info label="Valor">{brl(o.valor)}</Info>
            <Info label="Custo">{brl(custo)}</Info>
            <Info label="Margem">
              <span className={margem(o.valor, custo) < 0.2 ? "font-medium text-red" : "font-medium text-green"}>
                {pct(margem(o.valor, custo))} · {brl(o.valor - custo)}
              </span>
            </Info>
            <Info label="Criado em">{fmtDataCompleta(o.criadoEm)}</Info>
            <Info label="Enviado em">{fmtDataCompleta(o.enviadoEm)}</Info>
            {o.respondidoEm && <Info label={o.situacao === "Aprovado" ? "Aprovado em" : "Recusado em"}>{fmtDataCompleta(o.respondidoEm)}</Info>}
            {o.motivoRecusa && <Info label="Motivo">{o.motivoRecusa}</Info>}
          </Card>

          <Card className="flex flex-col gap-2.5">
            <CardHead title="Ações" />
            {wa && (
              <Button variant="secondary" icon={MessageCircle} href={wa} external full onClick={() => acoes.marcarEnviado(o.id)}>
                {o.situacao === "Rascunho" ? "Enviar pelo WhatsApp" : "Mandar mensagem"}
              </Button>
            )}
            {o.situacao !== "Aprovado" && (
              <Button variant="secondary" icon={Pencil} href={`/orcamentos/${o.id}/editar`} full>
                Editar
              </Button>
            )}
            <Button variant="secondary" icon={Copy} full onClick={() => router.push(`/orcamentos/${acoes.duplicarOrcamento(o.id)}`)}>
              Duplicar
            </Button>
            {!o.pedidoId && (
              <Button variant="danger" icon={Trash2} full onClick={() => setModal("excluir")}>
                Excluir
              </Button>
            )}
          </Card>
          <HistoricoDoItem tabela="orcamentos" id={o.id} />
        </div>
      </div>

      {modal === "aprovar" && <AprovarModal orcamento={o} onClose={() => setModal(null)} />}
      {modal === "recusar" && <RecusarModal id={o.id} onClose={() => setModal(null)} />}
      <Confirmar
        open={modal === "excluir"}
        onClose={() => setModal(null)}
        title="Excluir orçamento?"
        onConfirm={() => {
          acoes.excluirOrcamento(o.id);
          router.push("/orcamentos");
        }}
      >
        Isso não pode ser desfeito.
      </Confirmar>
    </>
  );
}

function EditarLink({ id }: { id: string }) {
  return (
    <Link href={`/orcamentos/${id}/editar`} className="text-[13px] font-medium text-accent md:text-sm">
      Editar
    </Link>
  );
}

function AprovarModal({ orcamento: o, onClose }: { orcamento: Orcamento; onClose: () => void }) {
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const formas = db.config.formas.filter((f) => f.ativo).map((f) => f.nome);
  const [entrega, setEntrega] = useState(addDias(hoje(), o.prazoDias));
  const [plano, setPlano] = useState<PlanoPagamento>({ sinalPct: db.config.sinalPadrao, formaSinal: formas[0], restante: "entrega", nParcelas: 2, formaRestante: formas[0] });
  const [sinalRecebido, setSinalRecebido] = useState(true);
  return (
    <Modal
      open
      onClose={onClose}
      wide
      title="Transformar em pedido"
      sub={`${o.titulo} · ${brl(o.valor)}`}
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            icon={Check}
            onClick={() => {
              const id = acoes.criarPedido({ clienteId: o.clienteId, orcamentoId: o.id, titulo: o.titulo, descricao: o.descricao, valor: o.valor, custoPrevisto: custoOrcamento(o), entrega, obs: "" }, plano, sinalRecebido);
              router.push(`/pedidos/${id}`);
            }}
          >
            Criar pedido
          </Button>
        </>
      }
    >
      <Field label="Entrega prevista">
        <Input type="date" value={entrega} onChange={(e) => setEntrega(e.target.value)} />
      </Field>
      <PlanoFields plano={plano} onChange={setPlano} valor={o.valor} sinalRecebido={sinalRecebido} onSinalRecebido={setSinalRecebido} />
    </Modal>
  );
}

function RecusarModal({ id, onClose }: { id: string; onClose: () => void }) {
  const acoes = useAcoes();
  const [motivo, setMotivo] = useState(MOTIVOS_RECUSA[0]);
  return (
    <Modal
      open
      onClose={onClose}
      title="Cliente recusou"
      sub="O motivo ajuda a entender o que melhorar"
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            icon={null}
            onClick={() => {
              acoes.recusarOrcamento(id, motivo);
              onClose();
            }}
          >
            Marcar como recusado
          </Button>
        </>
      }
    >
      <Field label="Motivo">
        <Select value={motivo} onChange={(e) => setMotivo(e.target.value)} options={MOTIVOS_RECUSA} />
      </Field>
    </Modal>
  );
}
