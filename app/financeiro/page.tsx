import { CalendarDays, ChevronDown } from "lucide-react";
import { Button, Filters, KpiGrid, MobileList, PageHeader, Table, Two, ViewTabs } from "@/components/ui";
import { lancamentos } from "@/lib/data";

function Periodo() {
  return (
    <button type="button" className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-medium md:rounded-md">
      <CalendarDays size={16} className="text-muted" aria-hidden />
      <span className="flex-1 text-left">Dezembro de 2026</span>
      <ChevronDown size={16} className="text-muted" aria-hidden />
    </button>
  );
}

export default function Financeiro() {
  return (
    <>
      <PageHeader
        back
        title="Financeiro"
        sub="Entradas e despesas da oficina"
        actions={
          <>
            <Periodo />
            <Button>Nova despesa</Button>
          </>
        }
      />
      <ViewTabs />
      <KpiGrid
        items={[
          { label: "Entradas", value: "R$ 4.850", note: "Até hoje, 2/12", positive: true },
          { label: "Despesas", value: "R$ 3.120", note: "Material, luz e aluguel" },
          { label: "Saldo do mês", value: "R$ 1.730", note: "Entradas menos despesas" },
          { label: "Contas a pagar", value: "R$ 2.480", note: "2 até 10/12", alert: true },
        ]}
      />
      <Filters chips={[["Todos", null], ["Entradas", null], ["Despesas", null]]} search="Buscar lançamento" />
      <Table
        cols={[
          { label: "Data", width: "80px" },
          { label: "Descrição" },
          { label: "Categoria", width: "160px" },
          { label: "Forma", width: "120px" },
          { label: "Valor", width: "130px", align: "right" },
        ]}
        rows={lancamentos.map((l) => [
          l.data,
          <Two key="d" a={l.desc} b={l.det} />,
          l.cat,
          l.forma,
          <span key="v" className={`font-medium ${l.entrada ? "text-green" : ""}`}>{l.valor}</span>,
        ])}
      />
      <MobileList
        rows={lancamentos.map((l) => ({
          a: l.desc.replace(/^Compra \d+ · /, ""),
          b: `${l.data} · ${l.cat}`,
          right: <span className={`text-[15px] font-medium ${l.entrada ? "text-green" : ""}`}>{l.valor}</span>,
        }))}
      />
    </>
  );
}
