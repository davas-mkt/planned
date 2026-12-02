"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import { Button, Card, CardHead, Field, Filters, HBar, Input, KpiGrid, MobileList, Modal, PageHeader, Pill, SmallButton, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { Confirmar } from "@/components/forms";
import { useAcoes, useDB } from "@/lib/store";
import { addMeses, brl, fmtData, hoje, numStr, parseNum } from "@/lib/format";
import { bate, compraTone, numeroFmt, resumoItensCompra, situacaoCompra, valorCompra, type SituacaoCompra } from "@/lib/regras";
import type { Compra } from "@/lib/types";

const FILTROS = ["Todas", "Aguardando", "Parcialmente recebidas", "Recebidas"] as const;
type Filtro = (typeof FILTROS)[number];
const sit: Record<Filtro, SituacaoCompra | null> = { Todas: null, Aguardando: "Aguardando", "Parcialmente recebidas": "Parcialmente recebida", Recebidas: "Recebida" };

export default function Compras() {
  const db = useDB();
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState<Filtro>("Todas");
  const [busca, setBusca] = useState("");
  const [receber, setReceber] = useState<Compra | null>(null);
  const T = hoje();

  const forn = (id: string) => db.fornecedores.find((f) => f.id === id);
  const todas = [...db.compras].sort((a, b) => b.numero - a.numero);
  const lista = todas.filter((c) => (!sit[filtro] || situacaoCompra(c) === sit[filtro]) && bate(busca, forn(c.fornecedorId)?.nome, resumoItensCompra(c, db), c.numero));

  return (
    <>
      <PageHeader
        back
        title="Compras"
        sub="Pedidos de material aos fornecedores"
        actions={
          <>
            <Button variant="secondary" icon={Truck} href="/fornecedores">
              Fornecedores
            </Button>
            <Button href="/compras/nova">Nova compra</Button>
          </>
        }
      />
      <ViewTabs value={vista} onChange={setVista} />
      {vista === "Relatório" ? (
        <RelatorioCompras />
      ) : (
        <>
          <Filters chips={FILTROS.map((f) => [f, todas.filter((c) => !sit[f] || situacaoCompra(c) === sit[f]).length])} value={filtro} onChange={setFiltro} search="Buscar fornecedor ou material" busca={busca} onBusca={setBusca} />
          <Table
            cols={[
              { label: "Nº", width: "56px" },
              { label: "Fornecedor e materiais" },
              { label: "Valor", width: "110px", align: "right" },
              { label: "Pedido em", width: "96px" },
              { label: "Previsão", width: "96px" },
              { label: "Situação", width: "180px" },
              { label: "", width: "160px", align: "right" },
            ]}
            onRow={(i) => setReceber(lista[i])}
            empty="Nenhuma compra encontrada."
            rows={lista.map((c) => {
              const s = situacaoCompra(c);
              const atrasada = s !== "Recebida" && c.previsao < T;
              return [
                numeroFmt(c.numero),
                <Two key="f" a={forn(c.fornecedorId)?.nome ?? "—"} b={resumoItensCompra(c, db)} />,
                brl(valorCompra(c)),
                fmtData(c.data),
                <span key="p" className={atrasada ? "font-medium text-red" : ""}>
                  {s === "Recebida" ? "—" : fmtData(c.previsao)}
                </span>,
                <Pill key="s" tone={compraTone[s]}>
                  {s}
                </Pill>,
                s === "Recebida" ? (
                  <span key="a" className="text-[13px] text-muted">
                    Estoque atualizado
                  </span>
                ) : (
                  <SmallButton key="a" onClick={() => setReceber(c)}>
                    Confirmar chegada
                  </SmallButton>
                ),
              ];
            })}
          />
          <MobileList
            empty="Nenhuma compra encontrada."
            rows={lista.map((c) => {
              const s = situacaoCompra(c);
              return {
                onClick: () => setReceber(c),
                a: forn(c.fornecedorId)?.nome ?? "—",
                b: `${numeroFmt(c.numero)} · ${resumoItensCompra(c, db)}`,
                right: (
                  <>
                    <span className="text-[15px] font-medium">{brl(valorCompra(c))}</span>
                    <Pill tone={compraTone[s]}>{s === "Parcialmente recebida" ? "Parcial" : s}</Pill>
                  </>
                ),
              };
            })}
          />
        </>
      )}
      {receber && <ReceberModal compraId={receber.id} onClose={() => setReceber(null)} />}
    </>
  );
}

function ReceberModal({ compraId, onClose }: { compraId: string; onClose: () => void }) {
  const db = useDB();
  const acoes = useAcoes();
  const c = db.compras.find((x) => x.id === compraId);
  const [qtds, setQtds] = useState<Record<string, string>>(() => Object.fromEntries((c?.itens ?? []).map((i) => [i.id, numStr(i.qtd - i.recebido)])));
  const [excluir, setExcluir] = useState(false);
  if (!c) return null;
  const s = situacaoCompra(c);
  const forn = db.fornecedores.find((f) => f.id === c.fornecedorId);
  const desp = db.despesas.find((d) => d.id === c.despesaId);
  const algum = c.itens.some((i) => parseNum(qtds[i.id] ?? "0") > 0 && i.recebido < i.qtd);
  return (
    <>
      <Modal
        open
        wide
        onClose={onClose}
        title={`Compra ${numeroFmt(c.numero)} · ${forn?.nome ?? ""}`}
        sub={`${brl(valorCompra(c))} · pedida em ${fmtData(c.data)} · ${desp ? (desp.pagoEm ? `paga em ${fmtData(desp.pagoEm)}` : `vence ${fmtData(desp.vencimento)}`) : ""}`}
        footer={
          <>
            {s === "Aguardando" && (
              <Button variant="danger" icon={null} onClick={() => setExcluir(true)} className="md:mr-auto">
                Excluir compra
              </Button>
            )}
            <Button variant="secondary" icon={null} onClick={onClose}>
              Fechar
            </Button>
            {s !== "Recebida" && (
              <Button
                icon={null}
                disabled={!algum}
                onClick={() => {
                  acoes.receberCompra(c.id, Object.fromEntries(Object.entries(qtds).map(([k, v]) => [k, parseNum(v)])));
                  onClose();
                }}
              >
                Confirmar chegada
              </Button>
            )}
          </>
        }
      >
        {s !== "Recebida" && <p className="text-[13px] text-muted">Informe o que chegou. O estoque é atualizado e o custo do material passa a ser o desta compra.</p>}
        <div>
          {c.itens.map((i) => {
            const m = db.materiais.find((x) => x.id === i.materialId);
            const falta = i.qtd - i.recebido;
            return (
              <div key={i.id} className="flex items-center gap-3 border-t border-line py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium">{m?.nome ?? "Material removido"}</div>
                  <div className="text-[13px] text-muted">
                    {numStr(i.qtd)} {m?.un} × {brl(i.custoUnit)} · recebido {numStr(i.recebido)}
                  </div>
                </div>
                {falta > 0 ? (
                  <Field label="Chegou" className="w-24">
                    <Input value={qtds[i.id] ?? ""} onChange={(e) => setQtds({ ...qtds, [i.id]: e.target.value })} inputMode="decimal" />
                  </Field>
                ) : (
                  <Pill tone="green">Recebido</Pill>
                )}
              </div>
            );
          })}
        </div>
        {c.obs && <p className="text-sm text-muted">{c.obs}</p>}
      </Modal>
      <Confirmar
        open={excluir}
        onClose={() => setExcluir(false)}
        title="Excluir compra?"
        onConfirm={() => {
          acoes.excluirCompra(c.id);
          onClose();
        }}
      >
        A conta a pagar desta compra também será excluída.
      </Confirmar>
    </>
  );
}

function RelatorioCompras() {
  const db = useDB();
  const T = hoje();
  const inicio = addMeses(T, -6);
  const periodo = db.compras.filter((c) => c.data >= inicio);
  const desp = db.despesas.filter((d) => d.categoria === "Material" && d.vencimento >= inicio);
  const total = desp.reduce((s, d) => s + d.valor, 0);
  const porForn = new Map<string, number>();
  periodo.forEach((c) => {
    const n = db.fornecedores.find((f) => f.id === c.fornecedorId)?.nome ?? "—";
    porForn.set(n, (porForn.get(n) ?? 0) + valorCompra(c));
  });
  const ord = [...porForn.entries()].sort((a, b) => b[1] - a[1]);
  const maxF = Math.max(1, ...ord.map(([, v]) => v));
  const pendentes = db.compras.filter((c) => situacaoCompra(c) !== "Recebida");
  const atrasadas = pendentes.filter((c) => c.previsao < T);
  return (
    <>
      <KpiGrid
        items={[
          { label: "Gasto com material", value: brl(total), note: "Últimos 6 meses" },
          { label: "Compras registradas", value: String(periodo.length), note: "Últimos 6 meses" },
          { label: "Aguardando entrega", value: String(pendentes.length), note: brl(pendentes.reduce((s, c) => s + valorCompra(c), 0)) },
          { label: "Entregas atrasadas", value: String(atrasadas.length), note: atrasadas.length ? "Cobrar o fornecedor" : "Nenhuma", alert: atrasadas.length > 0 },
        ]}
      />
      <Card className="flex flex-col gap-4">
        <CardHead title="Por fornecedor" sub="Compras registradas no sistema, últimos 6 meses" />
        {ord.length === 0 && <p className="text-sm text-muted">Nenhuma compra no período.</p>}
        {ord.map(([f, v]) => (
          <HBar key={f} label={f} value={v} max={maxF} text={brl(v)} color="var(--ink)" />
        ))}
      </Card>
    </>
  );
}
