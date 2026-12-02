import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Card, PageHeader, Pill } from "@/components/ui";
import { semana, tipoTone } from "@/lib/data";

const legenda = [
  ["Entrega", "var(--accent)"],
  ["Instalação", "var(--green)"],
  ["Medição", "var(--blue)"],
  ["Visita", "var(--muted)"],
] as const;

const soft: Record<string, string> = { accent: "bg-accent-soft", green: "bg-green-soft", blue: "bg-blue-soft", gray: "bg-gray-soft", red: "bg-red-soft" };
const strong: Record<string, string> = { accent: "text-accent", green: "text-green", blue: "text-blue", gray: "text-muted", red: "text-red" };

export default function Agenda() {
  return (
    <>
      <PageHeader back title="Agenda" sub="Entregas, visitas, medições e instalações" actions={<Button>Novo compromisso</Button>} />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-label="Semana anterior" className="rounded-md border border-line bg-surface p-2"><ChevronLeft size={16} /></button>
        <span className="flex-1 text-center text-base font-medium md:flex-none md:text-lg">30 de novembro a 6 de dezembro</span>
        <button type="button" aria-label="Próxima semana" className="rounded-md border border-line bg-surface p-2"><ChevronRight size={16} /></button>
        <div className="ml-auto hidden items-center gap-4 md:flex">
          {legenda.map(([l, c]) => (
            <span key={l} className="flex items-center gap-1.5 text-[13px] text-muted">
              <span className="size-2 rounded-full" style={{ background: c }} />
              {l}
            </span>
          ))}
          <div className="flex gap-0.5 rounded-md bg-gray-soft p-[3px]">
            <span className="rounded bg-surface px-3 py-1 text-[13px] font-medium">Semana</span>
            <span className="px-3 py-1 text-[13px] font-medium text-muted">Mês</span>
          </div>
        </div>
      </div>

      {/* Desktop: grade da semana */}
      <Card pad={false} className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-7">
          {semana.map((d, i) => (
            <div key={d.num} className={`flex min-h-[560px] flex-col gap-2 p-2.5 pt-3.5 ${i < 6 ? "border-r border-line" : ""} ${i >= 5 ? "bg-surface-muted" : ""}`}>
              <div className="flex items-center gap-2 px-1 pb-1.5">
                <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">{d.dia}</span>
                <span className={`rounded-full px-[7px] py-px text-[15px] font-medium ${d.hoje ? "bg-btn text-btn-text" : ""}`}>{d.num}</span>
              </div>
              {d.itens.map((e, j) => {
                const t = tipoTone[e.tipo];
                return (
                  <div key={j} className={`rounded-md px-2.5 py-2 ${soft[t]}`}>
                    <div className={`text-xs font-medium ${strong[t]}`}>{e.tipo}</div>
                    <div className="text-sm font-medium">{e.titulo}</div>
                    <div className="text-xs text-muted">{e.detalhe}</div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

      {/* Celular: faixa de dias + lista */}
      <div className="grid grid-cols-7 gap-1 md:hidden">
        {semana.map((d) => (
          <div key={d.num} className={`flex flex-col items-center gap-1 rounded-lg py-2 ${d.hoje ? "bg-btn text-btn-text" : "border border-line bg-surface"}`}>
            <span className={`text-[11px] font-medium ${d.hoje ? "opacity-70" : "text-muted"}`}>{d.dia[0]}</span>
            <span className="text-base font-medium">{d.num}</span>
            <span className={`size-[5px] rounded-full ${d.itens.length ? (d.hoje ? "bg-btn-text" : "bg-accent") : ""}`} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {semana
          .filter((d) => d.itens.length && Number(d.num) >= 2 && Number(d.num) < 30)
          .map((d) => (
            <div key={d.num} className="flex flex-col gap-2">
              <span className="text-sm font-medium text-muted">{d.hoje ? `Hoje, ${d.dia.toLowerCase()} ${d.num}/12` : `${d.dia}, ${d.num}/12`}</span>
              <div className="rounded-[10px] border border-line bg-surface">
                {d.itens.map((e, j) => (
                  <div key={j} className={`flex gap-3.5 px-4 py-3 ${j ? "border-t border-line" : ""}`}>
                    <span className="w-12 shrink-0 text-[15px] font-medium">{e.titulo}</span>
                    <div className="flex flex-col items-start gap-1">
                      <Pill tone={tipoTone[e.tipo]}>{e.tipo}</Pill>
                      <span className="text-[13px] text-muted">{e.detalhe}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </>
  );
}
