import { Button, Filters, MobileList, PageHeader, Pill, Table, Two, ViewTabs } from "@/components/ui";
import { etapaTone, pedidos } from "@/lib/data";

export default function Pedidos() {
  return (
    <>
      <PageHeader title="Pedidos" sub="7 em andamento, 2 atrasados" actions={<Button>Novo pedido</Button>} />
      <ViewTabs />
      <Filters
        chips={[["Em andamento", 7], ["Aguardando início", 1], ["Em produção", 3], ["Acabamento", 1], ["Pronto", 2], ["Entregues", null]]}
        search="Buscar pedido"
      />
      <Table
        cols={[
          { label: "Nº", width: "56px" },
          { label: "Cliente e móvel" },
          { label: "Etapa", width: "150px" },
          { label: "Valor", width: "110px", align: "right" },
          { label: "Recebido", width: "110px", align: "right" },
          { label: "Entrega", width: "170px", align: "right" },
        ]}
        rows={pedidos.map((p) => [
          p.n,
          <Two key="c" a={p.cliente} b={p.movel} />,
          <Pill key="e" tone={etapaTone[p.etapa]}>{p.etapa}</Pill>,
          p.valor,
          p.recebido,
          <span key="d" className={p.atrasado ? "font-medium text-red" : ""}>{p.entrega}</span>,
        ])}
      />
      <MobileList
        rows={pedidos.map((p) => ({
          a: p.cliente,
          b: `${p.n} · ${p.movel}`,
          right: (
            <>
              <Pill tone={etapaTone[p.etapa]}>{p.etapa}</Pill>
              <span className={`text-xs ${p.atrasado ? "font-medium text-red" : "text-muted"}`}>
                {p.atrasado ? p.entrega.split(" · ")[1] : p.entrega}
              </span>
            </>
          ),
        }))}
      />
    </>
  );
}
