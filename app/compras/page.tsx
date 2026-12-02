import { Button, Filters, MobileList, PageHeader, Pill, Table, Two, ViewTabs } from "@/components/ui";
import { compraTone, compras } from "@/lib/data";

export default function Compras() {
  return (
    <>
      <PageHeader back title="Compras" sub="Pedidos de material aos fornecedores" actions={<Button>Nova compra</Button>} />
      <ViewTabs />
      <Filters chips={[["Todas", 31], ["Aguardando", 2], ["Parcialmente recebidas", 1], ["Recebidas", 28]]} search="Buscar fornecedor" />
      <Table
        cols={[
          { label: "Nº", width: "56px" },
          { label: "Fornecedor e materiais" },
          { label: "Valor", width: "110px", align: "right" },
          { label: "Pedido em", width: "100px" },
          { label: "Previsão", width: "100px" },
          { label: "Situação", width: "180px" },
          { label: "", width: "150px", align: "right" },
        ]}
        rows={compras.map((c) => [
          c.n,
          <Two key="f" a={c.forn} b={c.itens} />,
          c.valor,
          c.data,
          c.prev,
          <Pill key="s" tone={compraTone[c.situacao]}>{c.situacao}</Pill>,
          c.situacao === "Recebida" ? (
            <span key="a" className="text-[13px] text-muted">Estoque atualizado</span>
          ) : (
            <button key="a" type="button" className="rounded-md border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-surface-muted">
              Confirmar chegada
            </button>
          ),
        ])}
      />
      <MobileList
        rows={compras.map((c) => ({
          a: c.forn,
          b: `${c.n} · ${c.itens}`,
          right: (
            <>
              <span className="text-[15px] font-medium">{c.valor}</span>
              <Pill tone={compraTone[c.situacao]}>{c.situacao === "Parcialmente recebida" ? "Parcial" : c.situacao}</Pill>
            </>
          ),
        }))}
      />
    </>
  );
}
