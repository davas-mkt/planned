import { Eye, MessageCircle } from "lucide-react";
import { Button, Filters, IconButton, MobileList, PageHeader, Table, Two } from "@/components/ui";
import { clientes } from "@/lib/data";

export default function Clientes() {
  return (
    <>
      <PageHeader title="Clientes" sub="64 clientes cadastrados" actions={<Button>Novo cliente</Button>} />
      <Filters chips={[["Todos", 64], ["Com pedido em andamento", 7], ["Com pagamento pendente", 3]]} search="Buscar nome ou telefone" />
      <Table
        cols={[
          { label: "Cliente" },
          { label: "Telefone", width: "150px" },
          { label: "Bairro", width: "130px" },
          { label: "Pedidos", width: "70px", align: "right" },
          { label: "Último serviço", width: "200px" },
          { label: "Total", width: "110px", align: "right" },
          { label: "", width: "76px", align: "right" },
        ]}
        rows={clientes.map((c) => [
          <Two key="n" a={c.nome} b={c.obs} />,
          c.tel,
          c.bairro,
          c.pedidos,
          c.ultimo,
          c.total,
          <div key="a" className="flex gap-1.5">
            <IconButton icon={MessageCircle} label={`WhatsApp de ${c.nome}`} tone="green" />
            <IconButton icon={Eye} label={`Ver ${c.nome}`} />
          </div>,
        ])}
      />
      <MobileList
        rows={clientes.map((c) => ({
          a: c.nome,
          b: `${c.tel} · ${c.pedidos === 0 ? "orçamento aberto" : c.pedidos === 1 ? "1 pedido" : `${c.pedidos} pedidos`}`,
          right: <IconButton icon={MessageCircle} label={`WhatsApp de ${c.nome}`} tone="green" />,
        }))}
      />
    </>
  );
}
