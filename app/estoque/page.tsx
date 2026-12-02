import { ArrowDownUp } from "lucide-react";
import { Button, Filters, MobileList, PageHeader, Pill, Table, Two, ViewTabs } from "@/components/ui";
import { materiais } from "@/lib/data";

function Nivel({ qtd, min, un, compact }: { qtd: number; min: number; un: string; compact?: boolean }) {
  const baixo = qtd < min;
  const pct = Math.min(100, (qtd / (min * 3)) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      {!compact && <span className={`font-medium ${baixo ? "text-red" : ""}`}>{qtd} {un}</span>}
      <div className="h-[5px] w-full max-w-[200px] rounded-full bg-track">
        <div className="h-[5px] rounded-full" style={{ width: `${Math.max(4, pct)}%`, background: baixo ? "var(--red)" : "var(--subtle)" }} />
      </div>
    </div>
  );
}

export default function Estoque() {
  return (
    <>
      <PageHeader
        back
        title="Estoque"
        sub="Materiais da oficina"
        actions={
          <>
            <Button variant="secondary" icon={ArrowDownUp}>Registrar movimentação</Button>
            <Button className="hidden md:inline-flex">Novo material</Button>
          </>
        }
      />
      <ViewTabs />
      <Filters chips={[["Todos", 42], ["Acabando", 3], ["Chapas", null], ["Ferragens", null], ["Acabamentos", null]]} search="Buscar material" />
      <Table
        cols={[
          { label: "Material" },
          { label: "Categoria", width: "130px" },
          { label: "Disponível", width: "170px" },
          { label: "Mínimo", width: "100px", align: "right" },
          { label: "Última movimentação", width: "210px" },
          { label: "Situação", width: "100px" },
        ]}
        rows={materiais.map((m) => [
          <Two key="n" a={m.nome} b={m.det} />,
          m.cat,
          <Nivel key="q" {...m} />,
          `${m.min} ${m.un}`,
          <span key="m" className="text-sm">{m.mov}</span>,
          <Pill key="s" tone={m.qtd < m.min ? "red" : "green"}>{m.qtd < m.min ? "Acabando" : "OK"}</Pill>,
        ])}
      />
      <MobileList
        rows={materiais.map((m) => ({
          a: m.nome,
          b: `${m.qtd} de mín. ${m.min} ${m.un}`,
          extra: <div className="pt-2"><Nivel {...m} compact /></div>,
          right: <Pill tone={m.qtd < m.min ? "red" : "green"}>{m.qtd < m.min ? "Acabando" : "OK"}</Pill>,
        }))}
      />
    </>
  );
}
