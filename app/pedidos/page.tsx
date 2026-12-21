"use client";

import { useState } from "react";
import { Button, Filters, MobileList, PageHeader, Pill, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { RelatorioPedidos } from "@/components/relatorios";
import { useDB, useVePagamentos } from "@/lib/store";
import { brl, fmtDiaSemana, hoje, plural } from "@/lib/format";
import { bate, etapaFinal, etapaTone, numeroFmt, pedidoAberto, pedidoAtrasado, recebidoDoPedido, textoEntrega } from "@/lib/regras";

export default function Pedidos() {
  const vePagamentos = useVePagamentos();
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
        actions={vePagamentos ? <Button href="/pedidos/novo">Novo pedido</Button> : undefined}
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
              ...(vePagamentos ? [{ label: "Recebido", width: "110px", align: "right" as const }] : []),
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
                ...(vePagamentos
                  ? [
                      <span key="r" className={rec >= p.valor ? "text-green" : ""}>
                        {brl(rec)}
                      </span>,
                    ]
                  : []),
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
