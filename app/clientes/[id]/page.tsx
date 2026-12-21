"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarPlus, FileText, MessageCircle, Package, Trash2 } from "lucide-react";
import { Button, Card, CardHead, Info, KpiGrid, LinkButton, PageHeader, Pill } from "@/components/ui";
import { ClienteModal, CompromissoModal, Confirmar, PagamentoModal } from "@/components/forms";
import { NaoEncontrado } from "@/components/NaoEncontrado";
import { useAcoes, useDB, usePode, useVePagamentos } from "@/lib/store";
import { brl, fmtData, fmtDataCompleta, fmtDiaSemana, hoje, linkWhatsApp } from "@/lib/format";
import { etapaTone, numeroFmt, orcamentoTone, parcelaTone, situacaoParcela, tipoTone } from "@/lib/regras";
import type { Parcela } from "@/lib/types";

export default function ClienteDetalhe() {
  const { id } = useParams<{ id: string }>();
  const podeRota = usePode();
  const vePagamentos = useVePagamentos();
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const [modal, setModal] = useState<"editar" | "excluir" | "agenda" | null>(null);
  const [pagar, setPagar] = useState<Parcela | null>(null);

  const c = db.clientes.find((x) => x.id === id);
  if (!c) return <NaoEncontrado oque="Cliente" voltar="/clientes" />;
  const T = hoje();
  const pedidos = db.pedidos.filter((p) => p.clienteId === c.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const orcamentos = db.orcamentos.filter((o) => o.clienteId === c.id).sort((a, b) => b.numero - a.numero);
  const ids = new Set(pedidos.map((p) => p.id));
  const parcelas = db.parcelas.filter((x) => ids.has(x.pedidoId));
  const pendentes = parcelas.filter((x) => !x.recebidoEm);
  const agenda = db.compromissos.filter((x) => x.clienteId === c.id && x.data >= T).sort((a, b) => a.data.localeCompare(b.data));
  const podeExcluir = pedidos.length === 0 && orcamentos.length === 0;

  return (
    <>
      <PageHeader
        back
        backHref="/clientes"
        backLabel="Clientes"
        title={c.nome}
        sub={[c.telefone, c.bairro].filter(Boolean).join(" · ") || "Sem contato cadastrado"}
        actions={
          <>
            <Button icon={FileText} href={`/orcamentos/novo?cliente=${c.id}`}>
              Novo orçamento
            </Button>
            {podeRota("/pedidos/novo") && vePagamentos && (
              <Button variant="secondary" icon={Package} href={`/pedidos/novo?cliente=${c.id}`}>
                Novo pedido
              </Button>
            )}
            {c.telefone && (
              <Button variant="secondary" icon={MessageCircle} href={linkWhatsApp(c.telefone)} external>
                WhatsApp
              </Button>
            )}
          </>
        }
      />

      <KpiGrid
        items={[
          { label: "Total em pedidos", value: brl(pedidos.reduce((s, p) => s + p.valor, 0)), note: `${pedidos.length} ${pedidos.length === 1 ? "pedido" : "pedidos"}` },
          { label: "Recebido", value: brl(parcelas.filter((x) => x.recebidoEm).reduce((s, x) => s + x.valor, 0)), positive: true },
          {
            label: "A receber",
            value: brl(pendentes.reduce((s, x) => s + x.valor, 0)),
            note: pendentes.some((x) => situacaoParcela(x, db, T) === "Vencido") ? "Tem parcela vencida" : undefined,
            alert: pendentes.some((x) => situacaoParcela(x, db, T) === "Vencido"),
          },
          { label: "Orçamentos", value: String(orcamentos.length), note: `${orcamentos.filter((o) => o.situacao === "Aprovado").length} aprovados` },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Pedidos" />
            {pedidos.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum pedido ainda.</p>}
            {pedidos.map((p) => (
              <Link key={p.id} href={`/pedidos/${p.id}`} className="-mx-2 flex items-center gap-3 rounded-md border-t border-line px-2 py-3 hover:bg-surface-muted">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium">{p.titulo}</div>
                  <div className="text-[13px] text-muted">
                    {numeroFmt(p.numero)} · {p.entregueEm ? `entregue ${fmtData(p.entregueEm)}` : `entrega ${fmtData(p.entrega)}`}
                  </div>
                </div>
                <span className="text-[15px] font-medium">{brl(p.valor)}</span>
                <Pill tone={etapaTone(p.etapa, db.config)}>{p.etapa}</Pill>
              </Link>
            ))}
          </Card>

          <Card>
            <CardHead title="Orçamentos" />
            {orcamentos.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum orçamento ainda.</p>}
            {orcamentos.map((o) => (
              <Link key={o.id} href={`/orcamentos/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-md border-t border-line px-2 py-3 hover:bg-surface-muted">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium">{o.titulo}</div>
                  <div className="text-[13px] text-muted">
                    {numeroFmt(o.numero)} · {o.enviadoEm ? `enviado ${fmtData(o.enviadoEm)}` : "não enviado"}
                  </div>
                </div>
                <span className="text-[15px] font-medium">{brl(o.valor)}</span>
                <Pill tone={orcamentoTone[o.situacao]}>{o.situacao}</Pill>
              </Link>
            ))}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Dados" action={<LinkButton onClick={() => setModal("editar")}>Editar</LinkButton>} />
            <Info label="Telefone">{c.telefone || "—"}</Info>
            <Info label="Endereço">{[c.endereco, c.bairro].filter(Boolean).join(" · ") || "—"}</Info>
            <Info label="Observações">{c.obs || "—"}</Info>
            <Info label="Cliente desde">{fmtDataCompleta(c.criadoEm)}</Info>
          </Card>

          <Card>
            <CardHead title="Pagamentos pendentes" />
            {pendentes.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nada pendente.</p>}
            {pendentes.map((x) => {
              const s = situacaoParcela(x, db, T);
              return (
                <button key={x.id} type="button" onClick={() => setPagar(x)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-md border-t border-line px-2 py-3 text-left hover:bg-surface-muted">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{brl(x.valor)}</div>
                    <div className="truncate text-[13px] text-muted">
                      {x.descricao} · {x.vencimento ? fmtData(x.vencimento) : "na entrega"}
                    </div>
                  </div>
                  <Pill tone={parcelaTone[s]}>{s}</Pill>
                </button>
              );
            })}
          </Card>

          <Card>
            <CardHead
              title="Próximos compromissos"
              action={
                <LinkButton onClick={() => setModal("agenda")}>
                  <span className="inline-flex items-center gap-1">
                    <CalendarPlus size={14} /> Agendar
                  </span>
                </LinkButton>
              }
            />
            {agenda.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nada agendado.</p>}
            {agenda.map((x) => (
              <div key={x.id} className="flex items-center gap-3 border-t border-line py-2.5">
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

          {podeExcluir && (
            <Button variant="danger" icon={Trash2} onClick={() => setModal("excluir")}>
              Excluir cliente
            </Button>
          )}
        </div>
      </div>

      {modal === "editar" && <ClienteModal open cliente={c} onClose={() => setModal(null)} />}
      {modal === "agenda" && <CompromissoModal preset={{ clienteId: c.id, endereco: c.endereco }} onClose={() => setModal(null)} />}
      {pagar && <PagamentoModal parcela={pagar} onClose={() => setPagar(null)} />}
      <Confirmar
        open={modal === "excluir"}
        onClose={() => setModal(null)}
        title="Excluir cliente?"
        onConfirm={() => {
          acoes.excluirCliente(c.id);
          router.push("/clientes");
        }}
      />
    </>
  );
}
