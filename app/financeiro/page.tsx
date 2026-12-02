"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Card, CardHead, Filters, HBar, KpiGrid, MobileList, PageHeader, SmallButton, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { DespesaModal } from "@/components/forms";
import { useAcoes, useDB } from "@/lib/store";
import { addDias, addMeses, brl, fmtData, fmtMes, hoje, MESES_CURTOS, mesDe } from "@/lib/format";
import { bate, numeroFmt } from "@/lib/regras";
import type { Despesa } from "@/lib/types";

const FILTROS = ["Todos", "Entradas", "Despesas", "A pagar"] as const;
type Filtro = (typeof FILTROS)[number];

type Linha = { key: string; data: string; desc: string; det: string; cat: string; forma: string; valor: number; entrada: boolean; despesa?: Despesa; pedidoId?: string; aPagar?: boolean };

export default function Financeiro() {
  const db = useDB();
  const acoes = useAcoes();
  const T = hoje();
  const [mes, setMes] = useState(mesDe(T));
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState<{ d?: Despesa } | null>(null);

  const entradas: Linha[] = db.parcelas
    .filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === mes)
    .map((x) => {
      const p = db.pedidos.find((y) => y.id === x.pedidoId);
      const c = db.clientes.find((y) => y.id === p?.clienteId);
      return { key: x.id, data: x.recebidoEm!, desc: c?.nome ?? "Cliente", det: p ? `Pedido ${numeroFmt(p.numero)} · ${x.descricao.toLowerCase()}` : x.descricao, cat: "Recebimento", forma: x.forma, valor: x.valor, entrada: true, pedidoId: x.pedidoId };
    });
  const saidas: Linha[] = db.despesas
    .filter((d) => d.pagoEm && mesDe(d.pagoEm) === mes)
    .map((d) => ({ key: d.id, data: d.pagoEm!, desc: d.descricao, det: d.detalhe, cat: d.categoria, forma: d.forma, valor: d.valor, entrada: false, despesa: d }));
  const aPagar: Linha[] = db.despesas
    .filter((d) => !d.pagoEm)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
    .map((d) => ({ key: d.id, data: d.vencimento, desc: d.descricao, det: d.detalhe, cat: d.categoria, forma: d.forma, valor: d.valor, entrada: false, despesa: d, aPagar: true }));

  const totE = entradas.reduce((s, l) => s + l.valor, 0);
  const totS = saidas.reduce((s, l) => s + l.valor, 0);
  const totP = aPagar.reduce((s, l) => s + l.valor, 0);
  const prox7 = aPagar.filter((l) => l.data <= addDias(T, 7));
  const vencidas = aPagar.filter((l) => l.data < T);

  const base = filtro === "Entradas" ? entradas : filtro === "Despesas" ? saidas : filtro === "A pagar" ? aPagar : [...entradas, ...saidas];
  const lista = base.filter((l) => bate(busca, l.desc, l.det, l.cat)).sort((a, b) => (filtro === "A pagar" ? a.data.localeCompare(b.data) : b.data.localeCompare(a.data)));
  const atual = mes === mesDe(T);

  const sinal = (l: Linha) => `${l.entrada ? "+" : "−"} ${brl(l.valor)}`;
  const acao = (l: Linha) =>
    l.aPagar ? (
      <SmallButton key="a" tone="accent" onClick={() => acoes.pagarDespesa(l.key, T)}>
        Pagar
      </SmallButton>
    ) : null;

  return (
    <>
      <PageHeader
        back
        title="Financeiro"
        sub="Entradas e despesas da oficina"
        actions={
          <>
            <div className="flex items-center gap-1 rounded-lg border border-line bg-surface md:rounded-md">
              <button type="button" aria-label="Mês anterior" onClick={() => setMes(mesDe(addMeses(`${mes}-01`, -1)))} className="p-2.5 text-muted hover:text-ink">
                <ChevronLeft size={16} />
              </button>
              <span className="flex-1 text-center text-sm font-medium md:w-[150px]">{fmtMes(mes)}</span>
              <button type="button" aria-label="Próximo mês" onClick={() => setMes(mesDe(addMeses(`${mes}-01`, 1)))} className="p-2.5 text-muted hover:text-ink" disabled={atual}>
                <ChevronRight size={16} className={atual ? "opacity-30" : ""} />
              </button>
            </div>
            <Button onClick={() => setModal({})}>Nova despesa</Button>
          </>
        }
      />
      <ViewTabs value={vista} onChange={setVista} />
      <KpiGrid
        items={[
          { label: "Entradas", value: brl(totE), note: atual ? `Até hoje, ${fmtData(T)}` : fmtMes(mes), positive: true },
          { label: "Despesas pagas", value: brl(totS), note: [...new Set(saidas.map((l) => l.cat))].slice(0, 3).join(", ") || "Nenhuma" },
          { label: "Saldo do mês", value: brl(totE - totS), note: "Entradas menos despesas", positive: totE - totS > 0 },
          {
            label: "Contas a pagar",
            value: brl(totP),
            note: vencidas.length ? `${vencidas.length} vencida${vencidas.length > 1 ? "s" : ""}` : prox7.length ? `${prox7.length} nos próximos 7 dias` : "Nada vencendo",
            alert: vencidas.length + prox7.length > 0,
          },
        ]}
      />
      {vista === "Relatório" ? (
        <RelatorioFinanceiro mes={mes} />
      ) : (
        <>
          <Filters chips={FILTROS.map((f) => [f, f === "A pagar" ? aPagar.length : null])} value={filtro} onChange={setFiltro} search="Buscar lançamento" busca={busca} onBusca={setBusca} />
          {filtro === "A pagar" && <p className="-mt-1 text-[13px] text-muted">Contas em aberto de todos os meses, por vencimento.</p>}
          <Table
            cols={[
              { label: filtro === "A pagar" ? "Vence" : "Data", width: "80px" },
              { label: "Descrição" },
              { label: "Categoria", width: "160px" },
              { label: "Forma", width: "130px" },
              { label: "Valor", width: "130px", align: "right" },
              { label: "", width: "80px", align: "right" },
            ]}
            hrefs={lista.map((l) => (l.pedidoId ? `/pedidos/${l.pedidoId}` : undefined))}
            onRow={(i) => lista[i].despesa && setModal({ d: lista[i].despesa })}
            empty="Nenhum lançamento."
            rows={lista.map((l) => [
              <span key="d" className={l.aPagar && l.data < T ? "font-medium text-red" : ""}>
                {fmtData(l.data)}
              </span>,
              <Two key="t" a={l.desc} b={l.det || "—"} />,
              l.cat,
              l.forma,
              <span key="v" className={`font-medium ${l.entrada ? "text-green" : ""}`}>
                {sinal(l)}
              </span>,
              acao(l),
            ])}
          />
          <MobileList
            empty="Nenhum lançamento."
            rows={lista.map((l) => ({
              href: l.pedidoId ? `/pedidos/${l.pedidoId}` : undefined,
              onClick: l.despesa ? () => setModal({ d: l.despesa }) : undefined,
              a: l.desc.replace(/^Compra \d+ · /, ""),
              b: `${l.aPagar ? "vence " : ""}${fmtData(l.data)} · ${l.cat}`,
              right: (
                <>
                  <span className={`text-[15px] font-medium ${l.entrada ? "text-green" : ""}`}>{sinal(l)}</span>
                  {acao(l)}
                </>
              ),
            }))}
          />
        </>
      )}
      {modal && <DespesaModal despesa={modal.d} onClose={() => setModal(null)} />}
    </>
  );
}

function RelatorioFinanceiro({ mes }: { mes: string }) {
  const db = useDB();
  const pagas = db.despesas.filter((d) => d.pagoEm && mesDe(d.pagoEm) === mes);
  const total = pagas.reduce((s, d) => s + d.valor, 0);
  const porCat = new Map<string, number>();
  pagas.forEach((d) => porCat.set(d.categoria, (porCat.get(d.categoria) ?? 0) + d.valor));
  const ord = [...porCat.entries()].sort((a, b) => b[1] - a[1]);
  const meses = Array.from({ length: 6 }, (_, i) => mesDe(addMeses(`${mes}-01`, i - 5)));
  const linhas = meses.map((m) => {
    const e = db.parcelas.filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === m).reduce((s, x) => s + x.valor, 0);
    const s = db.despesas.filter((d) => d.pagoEm && mesDe(d.pagoEm) === m).reduce((t, d) => t + d.valor, 0);
    return { m, e, s };
  });
  const max = Math.max(1, ...linhas.flatMap((l) => [l.e, l.s]));
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-4">
        <CardHead title="Despesas por categoria" sub={`${fmtMes(mes)} · ${brl(total)}`} />
        {ord.length === 0 && <p className="text-sm text-muted">Nenhuma despesa paga neste mês.</p>}
        {ord.map(([c, v]) => (
          <HBar key={c} label={c} value={v} max={total} text={brl(v)} color="var(--ink)" />
        ))}
      </Card>
      <Card>
        <CardHead title="Entradas e despesas" sub="Últimos 6 meses" />
        <div className="flex items-center gap-4 pb-3 text-[13px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-green" /> Entradas
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-ink" /> Despesas
          </span>
        </div>
        {linhas.map((l) => (
          <div key={l.m} className="flex items-center gap-3 border-t border-line py-2.5">
            <span className="w-9 text-sm text-muted">{MESES_CURTOS[Number(l.m.slice(5)) - 1]}</span>
            <div className="flex flex-1 flex-col gap-1">
              <div className="h-2 rounded bg-green" style={{ width: `${Math.max(1, (l.e / max) * 100)}%` }} />
              <div className="h-2 rounded bg-ink" style={{ width: `${Math.max(1, (l.s / max) * 100)}%` }} />
            </div>
            <span className={`w-[96px] text-right text-sm font-medium ${l.e - l.s >= 0 ? "text-green" : "text-red"}`}>{brl(l.e - l.s)}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
