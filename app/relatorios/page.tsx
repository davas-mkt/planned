import { CalendarDays, ChevronDown, Download } from "lucide-react";
import { Button, Card, CardHead, HBar, KpiGrid, PageHeader } from "@/components/ui";

const meses = [
  ["Jul", 24.1],
  ["Ago", 27.8],
  ["Set", 29.6],
  ["Out", 33.2],
  ["Nov", 38.4],
  ["Dez", 4.9],
] as const;

const materiais = [
  ["MDF branco 18 mm", "64 chapas", "R$ 14.720"],
  ["MDF freijó 18 mm", "22 chapas", "R$ 8.140"],
  ["Dobradiça com amortecedor", "310 un.", "R$ 3.410"],
  ["Corrediça telescópica 45 cm", "96 pares", "R$ 3.070"],
  ["Fita de borda branca 22 mm", "14 rolos", "R$ 980"],
];

export default function Relatorios() {
  return (
    <>
      <PageHeader
        back
        title="Relatórios"
        sub="Visão geral de todos os módulos"
        actions={
          <>
            <button type="button" className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-medium md:rounded-md">
              <CalendarDays size={16} className="text-muted" aria-hidden />
              <span className="flex-1 text-left">Últimos 6 meses</span>
              <ChevronDown size={16} className="text-muted" aria-hidden />
            </button>
            <Button variant="secondary" icon={Download} className="hidden md:inline-flex">Exportar PDF</Button>
          </>
        }
      />
      <KpiGrid
        items={[
          { label: "Faturamento", value: "R$ 182.400", note: "+12% sobre o semestre anterior" },
          { label: "Margem média", value: "37%", note: "Custo de material sobre o valor" },
          { label: "Pedidos entregues", value: "41", note: "Tempo médio: 19 dias" },
          { label: "Taxa de aprovação", value: "61%", note: "58 de 95 orçamentos" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <CardHead title="Faturamento por mês" sub="Valor recebido em cada mês" />
          <div className="flex items-end gap-3 pt-3 md:gap-[18px]" role="img" aria-label="Gráfico de faturamento de julho a dezembro">
            {meses.map(([m, v]) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-2">
                <span className={`text-[11px] font-medium md:text-xs ${m === "Dez" ? "text-muted" : ""}`}>
                  <span className="md:hidden">{Math.round(v)}</span>
                  <span className="hidden md:inline">R$ {String(v).replace(".", ",")} mil</span>
                </span>
                <div
                  className="w-full rounded-t"
                  style={{
                    height: `${Math.round((v / 40) * 200)}px`,
                    background: m === "Dez" ? "var(--line)" : m === "Nov" ? "var(--accent)" : "var(--ink)",
                  }}
                />
                <span className="text-xs text-muted md:text-[13px]">{m}</span>
              </div>
            ))}
          </div>
          <p className="pt-3 text-xs text-muted">Dezembro em andamento</p>
        </Card>

        <Card className="flex flex-col gap-4">
          <CardHead title="Orçamentos" sub="Respostas no período" />
          <HBar label="Aprovados" value={58} max={95} text="58" color="var(--green)" />
          <HBar label="Recusados" value={22} max={95} text="22" color="var(--red)" />
          <HBar label="Sem resposta" value={15} max={95} text="15" color="var(--subtle)" />
          <div className="border-t border-line pt-4">
            <p className="text-[13px] text-muted">Motivo mais comum de recusa</p>
            <p className="text-[15px] font-medium">Preço acima do esperado (9)</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Pedidos por etapa" sub="Situação hoje" />
          <HBar label="Aguardando início" value={1} max={4} text="1" color="var(--accent)" />
          <HBar label="Em produção" value={3} max={4} text="3" color="var(--accent)" />
          <HBar label="Acabamento" value={1} max={4} text="1" color="var(--accent)" />
          <HBar label="Pronto" value={2} max={4} text="2" color="var(--green)" />
          <div className="flex border-t border-line pt-4 text-sm">
            <span className="flex-1 text-muted">Entregues com atraso no período</span>
            <span className="font-medium text-red">6 de 41</span>
          </div>
        </Card>

        <Card>
          <CardHead title="Materiais mais usados" sub="Saída do estoque no período" />
          {materiais.map(([m, q, v]) => (
            <div key={m} className="flex items-center gap-3 border-t border-line py-3 text-[15px]">
              <span className="flex-1">{m}</span>
              <span className="text-sm text-muted">{q}</span>
              <span className="hidden w-[90px] text-right font-medium md:block">{v}</span>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
