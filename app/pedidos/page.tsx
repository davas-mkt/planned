"use client";

import { useState } from "react";
import { Button, Card, CardHead, Colunas, Filters, HBar, KpiGrid, MobileList, PageHeader, Pill, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { useDB } from "@/lib/store";
import { addMeses, brl, diffDias, fmtDiaSemana, hoje, MESES_CURTOS, mesDe, plural } from "@/lib/format";
import { bate, etapaFinal, etapaTone, numeroFmt, pedidoAberto, pedidoAtrasado, recebidoDoPedido, textoEntrega } from "@/lib/regras";

export default function Pedidos() {
  const db = useDB();
  const cfg = db.config;
  const final = etapaFinal(cfg);
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState("Em andamento");
  const [busca, setBusca] = useState("");
  const T = hoje();

  const cliente = (id: string) => db.clientes.find((c) => c.id === id);
  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg));
  const atrasados = abertos.filter((p) => pedidoAtrasado(p, cfg, T));
  const passa = (p: (typeof db.pedidos)[number], f: string) => (f === "Em andamento" ? pedidoAberto(p, cfg) : f === "Entregues" ? p.etapa === final : p.etapa === f);
  const chips: [string, number | null][] = [
    ["Em andamento", abertos.length],
    ...cfg.etapas.slice(0, -1).map((e): [string, number] => [e, abertos.filter((p) => p.etapa === e).length]),
    ["Entregues", null],
  ];
  const lista = db.pedidos
    .filter((p) => passa(p, filtro) && bate(busca, cliente(p.clienteId)?.nome, p.titulo, p.numero))
    .sort((a, b) => (filtro === "Entregues" ? (b.entregueEm ?? "").localeCompare(a.entregueEm ?? "") : a.entrega.localeCompare(b.entrega)));

  return (
    <>
      <PageHeader
        title="Pedidos"
        sub={`${abertos.length} em andamento${atrasados.length ? `, ${plural(atrasados.length, "atrasado", "atrasados")}` : ""}`}
        actions={<Button href="/pedidos/novo">Novo pedido</Button>}
      />
      <ViewTabs value={vista} onChange={setVista} />
      {vista === "Relatório" ? (
        <RelatorioPedidos />
      ) : (
        <>
          <Filters chips={chips} value={filtro} onChange={setFiltro} search="Buscar pedido" busca={busca} onBusca={setBusca} />
          <Table
            cols={[
              { label: "Nº", width: "56px" },
              { label: "Cliente e móvel" },
              { label: "Etapa", width: "150px" },
              { label: "Valor", width: "110px", align: "right" },
              { label: "Recebido", width: "110px", align: "right" },
              { label: "Entrega", width: "170px", align: "right" },
            ]}
            hrefs={lista.map((p) => `/pedidos/${p.id}`)}
            empty="Nenhum pedido encontrado."
            rows={lista.map((p) => {
              const rec = recebidoDoPedido(db, p.id);
              return [
                numeroFmt(p.numero),
                <Two key="c" a={cliente(p.clienteId)?.nome ?? "—"} b={p.titulo} />,
                <Pill key="e" tone={etapaTone(p.etapa, cfg)}>
                  {p.etapa}
                </Pill>,
                brl(p.valor),
                <span key="r" className={rec >= p.valor ? "text-green" : ""}>
                  {brl(rec)}
                </span>,
                <span key="d" className={pedidoAtrasado(p, cfg, T) ? "font-medium text-red" : ""}>
                  {textoEntrega(p, cfg, fmtDiaSemana, T)}
                </span>,
              ];
            })}
          />
          <MobileList
            empty="Nenhum pedido encontrado."
            rows={lista.map((p) => {
              const atr = pedidoAtrasado(p, cfg, T);
              const txt = textoEntrega(p, cfg, fmtDiaSemana, T);
              return {
                href: `/pedidos/${p.id}`,
                a: cliente(p.clienteId)?.nome ?? "—",
                b: `${numeroFmt(p.numero)} · ${p.titulo}`,
                right: (
                  <>
                    <Pill tone={etapaTone(p.etapa, cfg)}>{p.etapa}</Pill>
                    <span className={`text-xs ${atr ? "font-medium text-red" : "text-muted"}`}>{atr ? txt.split(" · ")[1] : txt}</span>
                  </>
                ),
              };
            })}
          />
        </>
      )}
    </>
  );
}

function RelatorioPedidos() {
  const db = useDB();
  const cfg = db.config;
  const T = hoje();
  const inicio = `${mesDe(addMeses(`${mesDe(T)}-01`, -5))}-01`;
  const entregues = db.pedidos.filter((p) => p.entregueEm && p.entregueEm >= inicio);
  const comAtraso = entregues.filter((p) => p.entregueEm! > p.entrega);
  const tempoMedio = entregues.length ? Math.round(entregues.reduce((s, p) => s + diffDias(p.criadoEm, p.entregueEm!), 0) / entregues.length) : 0;
  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg));
  const porEtapa = cfg.etapas.slice(0, -1).map((e) => [e, abertos.filter((p) => p.etapa === e).length] as const);
  const maxEtapa = Math.max(1, ...porEtapa.map(([, n]) => n));
  const meses = Array.from({ length: 6 }, (_, i) => mesDe(addMeses(`${mesDe(T)}-01`, i - 5)));
  const porMes = meses.map((m) => ({ label: MESES_CURTOS[Number(m.slice(5)) - 1], valor: entregues.filter((p) => mesDe(p.entregueEm!) === m).length, parcial: m === mesDe(T) }));
  return (
    <>
      <KpiGrid
        items={[
          { label: "Em andamento", value: String(abertos.length), note: brl(abertos.reduce((s, p) => s + p.valor, 0)) },
          { label: "Entregues (6 meses)", value: String(entregues.length), note: brl(entregues.reduce((s, p) => s + p.valor, 0)) },
          { label: "Tempo médio", value: `${tempoMedio} dias`, note: "Da aprovação à entrega" },
          { label: "Entregues com atraso", value: String(comAtraso.length), note: entregues.length ? `${Math.round((comAtraso.length / entregues.length) * 100)}% das entregas` : "—", alert: comAtraso.length > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Pedidos por etapa" sub="Situação hoje" />
          {porEtapa.map(([e, n]) => (
            <HBar key={e} label={e} value={n} max={maxEtapa} text={String(n)} color={etapaTone(e, cfg) === "green" ? "var(--green)" : "var(--accent)"} />
          ))}
        </Card>
        <Card>
          <CardHead title="Entregas por mês" sub="Quantidade de pedidos entregues" />
          <Colunas dados={porMes} fmt={(n) => String(n)} />
        </Card>
      </div>
    </>
  );
}
