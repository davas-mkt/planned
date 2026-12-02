"use client";

import { useState } from "react";
import { FileDown, MessageCircle } from "lucide-react";
import { Button, Card, CardHead, Colunas, Filters, HBar, IconButton, KpiGrid, MobileList, PageHeader, Pill, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { useDB } from "@/lib/store";
import { addMeses, brl, fmtData, haQuanto, hoje, MESES_CURTOS, mesDe, pct, plural } from "@/lib/format";
import { bate, custoOrcamento, margem, numeroFmt, orcamentoTone, orcamentoVencendo, validadeOrcamento } from "@/lib/regras";
import { textoWhatsAppOrcamento } from "@/lib/textos";
import { linkWhatsApp } from "@/lib/format";

const FILTROS = ["Todos", "Rascunho", "Enviados", "Aprovados", "Recusados"] as const;
type Filtro = (typeof FILTROS)[number];
const sit: Record<Filtro, string | null> = { Todos: null, Rascunho: "Rascunho", Enviados: "Enviado", Aprovados: "Aprovado", Recusados: "Recusado" };

export default function Orcamentos() {
  const db = useDB();
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [busca, setBusca] = useState("");
  const T = hoje();
  const mes = mesDe(T);

  const cliente = (id: string) => db.clientes.find((c) => c.id === id);
  const todos = [...db.orcamentos].sort((a, b) => b.numero - a.numero);
  const conta = (f: Filtro) => todos.filter((o) => !sit[f] || o.situacao === sit[f]).length;
  const lista = todos.filter((o) => (!sit[filtro] || o.situacao === sit[filtro]) && bate(busca, cliente(o.clienteId)?.nome, o.titulo, o.numero));

  const enviados = todos.filter((o) => o.situacao === "Enviado");
  const aprovMes = todos.filter((o) => o.situacao === "Aprovado" && o.respondidoEm && mesDe(o.respondidoEm) === mes);
  const respondidos90 = todos.filter((o) => (o.situacao === "Aprovado" || o.situacao === "Recusado") && o.respondidoEm && o.respondidoEm >= addMeses(T, -3));
  const aprov90 = respondidos90.filter((o) => o.situacao === "Aprovado").length;
  const vencendo = enviados.filter((o) => orcamentoVencendo(o, T));
  const doMes = todos.filter((o) => mesDe(o.criadoEm) === mes).length;

  return (
    <>
      <PageHeader title="Orçamentos" sub={`${plural(doMes, "orçamento", "orçamentos")} neste mês`} actions={<Button href="/orcamentos/novo">Novo orçamento</Button>} />
      <ViewTabs value={vista} onChange={setVista} />
      <div className={vista === "Lista" ? "hidden md:block" : ""}>
        <KpiGrid
          items={[
            { label: "Aguardando resposta", value: String(enviados.length), note: `${brl(enviados.reduce((s, o) => s + o.valor, 0))} em aberto` },
            { label: "Aprovados no mês", value: String(aprovMes.length), note: brl(aprovMes.reduce((s, o) => s + o.valor, 0)) },
            { label: "Taxa de aprovação", value: respondidos90.length ? pct(aprov90 / respondidos90.length) : "—", note: `${aprov90} de ${respondidos90.length} nos últimos 3 meses` },
            { label: "Vencendo em 7 dias", value: String(vencendo.length), note: vencendo.length ? "Validade termina logo" : "Nenhum perto de vencer", alert: vencendo.length > 0 },
          ]}
        />
      </div>

      {vista === "Relatório" ? (
        <RelatorioOrcamentos />
      ) : (
        <>
          <Filters chips={FILTROS.map((f) => [f, conta(f)])} value={filtro} onChange={setFiltro} search="Buscar cliente ou móvel" busca={busca} onBusca={setBusca} />
          <Table
            cols={[
              { label: "Nº", width: "56px" },
              { label: "Cliente e móvel" },
              { label: "Valor", width: "110px", align: "right" },
              { label: "Margem", width: "80px", align: "right" },
              { label: "Enviado", width: "96px" },
              { label: "Validade", width: "96px" },
              { label: "Situação", width: "110px" },
              { label: "", width: "76px", align: "right" },
            ]}
            hrefs={lista.map((o) => `/orcamentos/${o.id}`)}
            empty="Nenhum orçamento encontrado."
            rows={lista.map((o) => {
              const c = cliente(o.clienteId);
              const val = validadeOrcamento(o);
              return [
                numeroFmt(o.numero),
                <Two key="c" a={c?.nome ?? "—"} b={o.titulo} />,
                brl(o.valor),
                o.valor ? pct(margem(o.valor, custoOrcamento(o))) : "—",
                fmtData(o.enviadoEm),
                <span key="v" className={orcamentoVencendo(o, T) ? "font-medium text-red" : ""}>
                  {o.situacao === "Rascunho" ? "—" : fmtData(val)}
                </span>,
                <Pill key="p" tone={orcamentoTone[o.situacao]}>
                  {o.situacao}
                </Pill>,
                <div key="a" className="flex gap-1.5">
                  {o.situacao !== "Rascunho" && c && <IconButton icon={MessageCircle} label="Enviar pelo WhatsApp" tone="green" href={linkWhatsApp(c.telefone, textoWhatsAppOrcamento(o, c, db.config))} external />}
                  <IconButton icon={FileDown} label="Ver PDF" href={`/orcamentos/${o.id}/pdf`} />
                </div>,
              ];
            })}
          />
          <MobileList
            empty="Nenhum orçamento encontrado."
            rows={lista.map((o) => ({
              href: `/orcamentos/${o.id}`,
              a: cliente(o.clienteId)?.nome ?? "—",
              b: o.situacao === "Enviado" ? `${o.titulo} · ${o.enviadoEm ? `enviado ${haQuanto(o.enviadoEm, T)}` : ""}` : o.titulo,
              right: (
                <>
                  <span className="text-[15px] font-medium">{brl(o.valor)}</span>
                  <Pill tone={orcamentoTone[o.situacao]}>{o.situacao}</Pill>
                </>
              ),
            }))}
          />
        </>
      )}
    </>
  );
}

function RelatorioOrcamentos() {
  const db = useDB();
  const T = hoje();
  const meses = Array.from({ length: 6 }, (_, i) => mesDe(addMeses(`${mesDe(T)}-01`, i - 5)));
  const aprovados = db.orcamentos.filter((o) => o.situacao === "Aprovado" && o.respondidoEm);
  const porMes = meses.map((m) => ({
    label: MESES_CURTOS[Number(m.slice(5)) - 1],
    valor: aprovados.filter((o) => mesDe(o.respondidoEm!) === m).reduce((s, o) => s + o.valor, 0),
    parcial: m === mesDe(T),
  }));
  const periodo = db.orcamentos.filter((o) => o.enviadoEm && o.enviadoEm >= `${meses[0]}-01`);
  const n = (s: string) => periodo.filter((o) => o.situacao === s).length;
  const motivos = new Map<string, number>();
  periodo.filter((o) => o.motivoRecusa).forEach((o) => motivos.set(o.motivoRecusa!, (motivos.get(o.motivoRecusa!) ?? 0) + 1));
  const motivosOrd = [...motivos.entries()].sort((a, b) => b[1] - a[1]);
  const total = periodo.length;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <Card>
        <CardHead title="Valor aprovado por mês" sub="Últimos 6 meses" />
        <Colunas dados={porMes} fmt={(v) => (v >= 1000 ? `${Math.round(v / 100) / 10}`.replace(".", ",") + " mil" : brl(v))} />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHead title="Respostas" sub={`${total} enviados nos últimos 6 meses`} />
        <HBar label="Aprovados" value={n("Aprovado")} max={total} text={String(n("Aprovado"))} color="var(--green)" />
        <HBar label="Recusados" value={n("Recusado")} max={total} text={String(n("Recusado"))} color="var(--red)" />
        <HBar label="Sem resposta" value={n("Enviado")} max={total} text={String(n("Enviado"))} color="var(--subtle)" />
        <div className="border-t border-line pt-4">
          <p className="pb-2 text-[13px] text-muted">Motivos de recusa</p>
          {motivosOrd.length === 0 && <p className="text-sm text-muted">Nenhuma recusa no período.</p>}
          {motivosOrd.map(([m, q]) => (
            <div key={m} className="flex py-1 text-[15px]">
              <span className="flex-1">{m}</span>
              <span className="font-medium">{q}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
