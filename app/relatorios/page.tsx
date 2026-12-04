"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button, Input, PageHeader, Select } from "@/components/ui";
import { addDias, hoje } from "@/lib/format";
import {
  RelatorioAgenda,
  RelatorioClientes,
  RelatorioCompras,
  RelatorioEstoque,
  RelatorioFinanceiro,
  RelatorioGeral,
  RelatorioOrcamentos,
  RelatorioPedidos,
  RelatorioRecebimentos,
  type PropsRelatorio,
} from "@/components/relatorios";

const MODULOS: { id: string; label: string; sub: string; C: (p: PropsRelatorio) => React.ReactNode }[] = [
  { id: "geral", label: "Geral", sub: "Visão geral de todos os módulos", C: RelatorioGeral },
  { id: "orcamentos", label: "Orçamentos", sub: "Envios, aprovações e motivos de recusa", C: RelatorioOrcamentos },
  { id: "pedidos", label: "Pedidos", sub: "Produção, entregas e prazos", C: RelatorioPedidos },
  { id: "clientes", label: "Clientes", sub: "Quem compra mais e de onde", C: RelatorioClientes },
  { id: "recebimentos", label: "Recebimentos", sub: "O que entrou e o que falta receber", C: RelatorioRecebimentos },
  { id: "agenda", label: "Agenda", sub: "Visitas, medições, instalações e entregas", C: RelatorioAgenda },
  { id: "financeiro", label: "Financeiro", sub: "Entradas, despesas e saldo", C: RelatorioFinanceiro },
  { id: "estoque", label: "Estoque", sub: "Valor parado, uso e perdas de material", C: RelatorioEstoque },
  { id: "compras", label: "Compras", sub: "Gasto com material e fornecedores", C: RelatorioCompras },
];

const PERIODOS = [
  { value: "1", label: "Este mês" },
  { value: "3", label: "Últimos 3 meses" },
  { value: "6", label: "Últimos 6 meses" },
  { value: "12", label: "Últimos 12 meses" },
  { value: "personalizado", label: "Personalizado" },
];

function Conteudo() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const atual = MODULOS.find((m) => m.id === params.get("modulo")) ?? MODULOS[0];
  const [meses, setMeses] = useState("6");
  const [de, setDe] = useState(() => addDias(hoje(), -30));
  const [ate, setAte] = useState(() => hoje());
  const personalizado = meses === "personalizado";
  const props: PropsRelatorio = personalizado ? { de, fimEm: ate } : { meses: Number(meses) };

  const escolher = (id: string) => router.replace(id === "geral" ? pathname : `${pathname}?modulo=${id}`, { scroll: false });

  return (
    <>
      <PageHeader
        back
        title="Relatórios"
        sub={atual.sub}
        actions={
          <>
            <Select value={meses} onChange={(e) => setMeses(e.target.value)} options={PERIODOS} aria-label="Período" className="md:w-[190px]" />
            {personalizado && (
              <div className="grid grid-cols-2 gap-2.5 md:flex md:items-center md:gap-2">
                <label className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-2">
                  <span className="text-[13px] font-medium text-muted">De</span>
                  <Input type="date" value={de} max={ate} onChange={(e) => e.target.value && setDe(e.target.value)} aria-label="Data inicial" className="md:w-[150px]" />
                </label>
                <label className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-2">
                  <span className="text-[13px] font-medium text-muted">Até</span>
                  <Input type="date" value={ate} min={de} onChange={(e) => e.target.value && setAte(e.target.value)} aria-label="Data final" className="md:w-[150px]" />
                </label>
              </div>
            )}
            {/* Só no computador, como no Figma. O invólucro esconde: a classe no botão brigava com a dele. */}
            <div className="hidden md:block">
              <Button variant="secondary" icon={Download} onClick={() => window.print()}>
                Exportar PDF
              </Button>
            </div>
          </>
        }
      />

      {/* Celular e tablet: botões que quebram linha, sem rolar para o lado */}
      <div role="tablist" aria-label="Módulo" className="flex flex-wrap gap-2 lg:hidden print:hidden">
        {MODULOS.map((m) => {
          const on = m.id === atual.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => escolher(m.id)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${on ? "bg-btn text-btn-text" : "border border-line bg-surface text-ink"}`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      {/* Computador: abas sublinhadas */}
      <div role="tablist" aria-label="Módulo" className="hidden gap-6 border-b border-line lg:flex print:hidden">
        {MODULOS.map((m) => {
          const on = m.id === atual.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => escolher(m.id)}
              className={`-mb-px pb-2.5 text-[15px] whitespace-nowrap ${on ? "border-b-2 border-ink font-medium text-ink" : "text-muted hover:text-ink"}`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <h2 className="hidden text-xl font-medium print:block">{atual.label}</h2>

      <atual.C {...props} />
    </>
  );
}

export default function Relatorios() {
  return (
    <Suspense>
      <Conteudo />
    </Suspense>
  );
}
