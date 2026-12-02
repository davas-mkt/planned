import { FileDown, MessageCircle } from "lucide-react";
import { Button, Filters, IconButton, KpiGrid, MobileList, PageHeader, Pill, Table, Two, ViewTabs } from "@/components/ui";
import { orcamentoTone, orcamentos } from "@/lib/data";

export default function Orcamentos() {
  return (
    <>
      <PageHeader title="Orçamentos" sub="18 orçamentos em dezembro" actions={<Button>Novo orçamento</Button>} />
      <ViewTabs />
      <div className="hidden md:block">
        <KpiGrid
          items={[
            { label: "Aguardando resposta", value: "4", note: "R$ 31.200 em aberto" },
            { label: "Aprovados no mês", value: "9", note: "R$ 58.700" },
            { label: "Taxa de aprovação", value: "64%", note: "9 de 14 respondidos" },
            { label: "Vencendo em 7 dias", value: "2", note: "Validade termina logo", alert: true },
          ]}
        />
      </div>
      <Filters chips={[["Todos", 18], ["Rascunho", 2], ["Enviados", 4], ["Aprovados", 9], ["Recusados", 3]]} search="Buscar cliente ou móvel" />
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
        rows={orcamentos.map((o) => [
          o.n,
          <Two key="c" a={o.cliente} b={o.movel} />,
          o.valor,
          o.margem,
          o.enviado,
          <span key="v" className={o.vencendo ? "font-medium text-red" : ""}>{o.validade}</span>,
          <Pill key="p" tone={orcamentoTone[o.situacao]}>{o.situacao}</Pill>,
          <div key="a" className="flex gap-1.5">
            {o.situacao !== "Rascunho" && <IconButton icon={MessageCircle} label="Enviar pelo WhatsApp" tone="green" />}
            <IconButton icon={FileDown} label="Baixar PDF" />
          </div>,
        ])}
      />
      <MobileList
        rows={orcamentos.map((o) => ({
          a: o.cliente,
          b: o.validade !== "—" && o.situacao === "Enviado" ? `${o.movel} · vence ${o.validade}` : o.movel,
          right: (
            <>
              <span className="text-[15px] font-medium">{o.valor}</span>
              <Pill tone={orcamentoTone[o.situacao]}>{o.situacao}</Pill>
            </>
          ),
        }))}
      />
    </>
  );
}
