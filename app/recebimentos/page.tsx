import { Button, Filters, KpiGrid, MobileList, PageHeader, Pill, Table, Two, ViewTabs } from "@/components/ui";
import { recebimentoTone, recebimentos } from "@/lib/data";

export default function Recebimentos() {
  return (
    <>
      <PageHeader back title="Recebimentos" sub="Sinais, parcelas e pagamentos finais" actions={<Button>Registrar pagamento</Button>} />
      <ViewTabs />
      <KpiGrid
        items={[
          { label: "Recebido em dezembro", value: "R$ 4.850", note: "3 pagamentos", positive: true },
          { label: "A receber", value: "R$ 18.450", note: "8 parcelas" },
          { label: "Vencido", value: "R$ 2.300", note: "1 parcela", alert: true },
          { label: "Previsto até 31/12", value: "R$ 12.750", note: "Pela data de entrega" },
        ]}
      />
      <Filters chips={[["Pendentes", 8], ["Vencidos", 1], ["Recebidos", null]]} search="Buscar cliente" />
      <Table
        cols={[
          { label: "Cliente e pedido" },
          { label: "Parcela", width: "140px" },
          { label: "Forma", width: "110px" },
          { label: "Vencimento", width: "110px" },
          { label: "Valor", width: "110px", align: "right" },
          { label: "Situação", width: "100px" },
          { label: "", width: "96px", align: "right" },
        ]}
        rows={recebimentos.map((r) => [
          <Two key="c" a={r.cliente} b={r.pedido} />,
          r.parcela,
          r.forma,
          <span key="v" className={r.situacao === "Vencido" ? "font-medium text-red" : ""}>{r.venc}</span>,
          r.valor,
          <Pill key="s" tone={recebimentoTone[r.situacao]}>{r.situacao}</Pill>,
          r.situacao !== "Recebido" ? (
            <button key="b" type="button" className="rounded-md border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-surface-muted">
              Registrar
            </button>
          ) : null,
        ])}
      />
      <MobileList
        rows={recebimentos
          .filter((r) => r.situacao !== "Recebido")
          .map((r) => ({
            a: r.cliente,
            b: `${r.parcela === "Pagamento final" ? r.parcela : `Parcela ${r.parcela}`} · ${r.forma}`,
            right: (
              <>
                <span className="text-[15px] font-medium">{r.valor}</span>
                <span className={`text-xs ${r.situacao === "Vencido" ? "font-medium text-red" : "text-muted"}`}>
                  {r.situacao === "Vencido" ? `Venceu ${r.venc}` : r.venc === "Na entrega" ? r.venc : `Vence ${r.venc}`}
                </span>
              </>
            ),
          }))}
      />
    </>
  );
}
