"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Card, PageHeader, Pill } from "@/components/ui";
import { CompromissoModal } from "@/components/forms";
import { useDB } from "@/lib/store";
import { addDias, addMeses, DIAS, fmtMes, hoje, inicioSemana, MESES, mesDe, parseIso } from "@/lib/format";
import { itensAgenda, tipoTone, type ItemAgenda } from "@/lib/regras";
import type { Compromisso } from "@/lib/types";

const legenda = [
  ["Entrega", "var(--accent)"],
  ["Instalação", "var(--green)"],
  ["Medição", "var(--blue)"],
  ["Visita", "var(--muted)"],
] as const;

const soft: Record<string, string> = { accent: "bg-accent-soft", green: "bg-green-soft", blue: "bg-blue-soft", gray: "bg-gray-soft", red: "bg-red-soft" };
const strong: Record<string, string> = { accent: "text-accent", green: "text-green", blue: "text-blue", gray: "text-muted", red: "text-red" };

function tituloSemana(ini: string) {
  const a = parseIso(ini);
  const b = parseIso(addDias(ini, 6));
  const ma = MESES[a.getMonth()];
  const mb = MESES[b.getMonth()];
  return a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} de ${mb}` : `${a.getDate()} de ${ma} a ${b.getDate()} de ${mb}`;
}

export default function Agenda() {
  const db = useDB();
  const router = useRouter();
  const T = hoje();
  const [modo, setModo] = useState<"Semana" | "Mês">("Semana");
  const [ref, setRef] = useState(T);
  const [modal, setModal] = useState<{ c?: Compromisso; data?: string } | null>(null);

  const ini = modo === "Semana" ? inicioSemana(ref) : inicioSemana(`${mesDe(ref)}-01`);
  const fimMes = addDias(addMeses(`${mesDe(ref)}-01`, 1), -1);
  const nDias = modo === "Semana" ? 7 : Math.ceil((((parseIso(fimMes).getTime() - parseIso(ini).getTime()) / 86_400_000 + 1) / 7)) * 7;
  const dias = Array.from({ length: nDias }, (_, i) => addDias(ini, i));
  const itens = itensAgenda(db, dias[0], dias[dias.length - 1], T);
  const doDia = (d: string) => itens.filter((i) => i.data === d);

  const abrir = (i: ItemAgenda) => {
    if (i.href) router.push(i.href);
    else if (i.compromissoId) setModal({ c: db.compromissos.find((c) => c.id === i.compromissoId) });
  };
  const mover = (n: number) => setRef(modo === "Semana" ? addDias(ref, 7 * n) : addMeses(`${mesDe(ref)}-01`, n));
  const titulo = modo === "Semana" ? tituloSemana(ini) : fmtMes(mesDe(ref));

  return (
    <>
      <PageHeader back title="Agenda" sub="Entregas, visitas, medições e instalações" actions={<Button onClick={() => setModal({ data: T })}>Novo compromisso</Button>} />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-label="Anterior" onClick={() => mover(-1)} className="rounded-md border border-line bg-surface p-2 hover:bg-surface-muted">
          <ChevronLeft size={16} />
        </button>
        <span className="flex-1 text-center text-base font-medium md:flex-none md:text-lg">{titulo}</span>
        <button type="button" aria-label="Próximo" onClick={() => mover(1)} className="rounded-md border border-line bg-surface p-2 hover:bg-surface-muted">
          <ChevronRight size={16} />
        </button>
        {!dias.includes(T) && (
          <button type="button" onClick={() => setRef(T)} className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-surface-muted">
            Hoje
          </button>
        )}
        <div className="ml-auto hidden items-center gap-4 md:flex">
          {legenda.map(([l, c]) => (
            <span key={l} className="flex items-center gap-1.5 text-[13px] text-muted">
              <span className="size-2 rounded-full" style={{ background: c }} />
              {l}
            </span>
          ))}
          <div className="flex gap-0.5 rounded-md bg-gray-soft p-[3px]">
            {(["Semana", "Mês"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setModo(m)} className={`rounded px-3 py-1 text-[13px] font-medium ${modo === m ? "bg-surface" : "text-muted"}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop */}
      {modo === "Semana" ? (
        <Card pad={false} className="hidden overflow-hidden md:block">
          <div className="grid grid-cols-7">
            {dias.map((d, i) => {
              const dt = parseIso(d);
              return (
                <div
                  key={d}
                  onClick={() => setModal({ data: d })}
                  className={`flex min-h-[560px] cursor-pointer flex-col gap-2 p-2.5 pt-3.5 hover:bg-surface-muted/60 ${i < 6 ? "border-r border-line" : ""} ${i >= 5 ? "bg-surface-muted" : ""}`}
                >
                  <div className="flex items-center gap-2 px-1 pb-1.5">
                    <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">{DIAS[dt.getDay()]}</span>
                    <span className={`rounded-full px-[7px] py-px text-[15px] font-medium ${d === T ? "bg-btn text-btn-text" : ""}`}>{dt.getDate()}</span>
                  </div>
                  {doDia(d).map((e) => (
                    <Bloco key={e.key} e={e} onClick={() => abrir(e)} />
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card pad={false} className="hidden overflow-hidden md:block">
          <div className="grid grid-cols-7 border-b border-line">
            {[1, 2, 3, 4, 5, 6, 0].map((w) => (
              <div key={w} className="px-3 py-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase">
                {DIAS[w]}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {dias.map((d, i) => {
              const dt = parseIso(d);
              const fora = mesDe(d) !== mesDe(ref);
              const lst = doDia(d);
              return (
                <div
                  key={d}
                  onClick={() => setModal({ data: d })}
                  className={`flex min-h-[118px] cursor-pointer flex-col gap-1 p-1.5 hover:bg-surface-muted ${i % 7 < 6 ? "border-r border-line" : ""} ${i >= 7 ? "border-t border-line" : ""} ${fora ? "opacity-45" : ""}`}
                >
                  <span className={`self-start rounded-full px-[7px] py-px text-[13px] font-medium ${d === T ? "bg-btn text-btn-text" : ""}`}>{dt.getDate()}</span>
                  {lst.slice(0, 3).map((e) => {
                    const t = tipoTone[e.tipo];
                    return (
                      <button
                        key={e.key}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          abrir(e);
                        }}
                        className={`truncate rounded px-1.5 py-0.5 text-left text-xs font-medium ${soft[t]} ${strong[t]}`}
                      >
                        {e.hora ? `${e.hora} ` : ""}
                        {e.tipo === "Entrega" ? `Entrega · ${e.titulo}` : e.titulo}
                      </button>
                    );
                  })}
                  {lst.length > 3 && <span className="px-1.5 text-xs text-muted">+{lst.length - 3}</span>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Celular: faixa de dias + lista (sempre por semana) */}
      <div className="grid grid-cols-7 gap-1 md:hidden">
        {(modo === "Semana" ? dias : Array.from({ length: 7 }, (_, i) => addDias(inicioSemana(ref), i))).map((d) => {
          const dt = parseIso(d);
          const tem = itensAgenda(db, d, d, T).length > 0;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setModal({ data: d })}
              className={`flex flex-col items-center gap-1 rounded-lg py-2 ${d === T ? "bg-btn text-btn-text" : "border border-line bg-surface"}`}
            >
              <span className={`text-[11px] font-medium ${d === T ? "opacity-70" : "text-muted"}`}>{DIAS[dt.getDay()][0]}</span>
              <span className="text-base font-medium">{dt.getDate()}</span>
              <span className={`size-[5px] rounded-full ${tem ? (d === T ? "bg-btn-text" : "bg-accent") : ""}`} />
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {(() => {
          const semana = Array.from({ length: 7 }, (_, i) => addDias(inicioSemana(ref), i));
          const its = itensAgenda(db, semana[0], semana[6], T);
          const comItens = semana.filter((d) => its.some((i) => i.data === d));
          if (comItens.length === 0) return <p className="py-6 text-center text-sm text-muted">Nada marcado nesta semana.</p>;
          return comItens.map((d) => {
            const dt = parseIso(d);
            return (
              <div key={d} className="flex flex-col gap-2">
                <span className="text-sm font-medium text-muted">
                  {d === T ? "Hoje, " : ""}
                  {DIAS[dt.getDay()].toLowerCase()} {dt.getDate()}/{dt.getMonth() + 1}
                </span>
                <div className="rounded-[10px] border border-line bg-surface">
                  {its
                    .filter((i) => i.data === d)
                    .map((e, j) => (
                      <button key={e.key} type="button" onClick={() => abrir(e)} className={`flex w-full gap-3.5 px-4 py-3 text-left ${j ? "border-t border-line" : ""}`}>
                        <span className="w-12 shrink-0 text-[15px] font-medium">{e.hora || "—"}</span>
                        <div className="flex min-w-0 flex-col items-start gap-1">
                          <Pill tone={tipoTone[e.tipo]}>{e.tipo}</Pill>
                          <span className="text-[15px] font-medium">{e.titulo}</span>
                          {e.detalhe && <span className={`text-[13px] ${e.atrasado ? "text-red" : "text-muted"}`}>{e.detalhe}</span>}
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            );
          });
        })()}
      </div>

      {modal && <CompromissoModal compromisso={modal.c} data={modal.data} onClose={() => setModal(null)} />}
    </>
  );
}

function Bloco({ e, onClick }: { e: ItemAgenda; onClick: () => void }) {
  const t = tipoTone[e.tipo];
  return (
    <button
      type="button"
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
      className={`rounded-md px-2.5 py-2 text-left hover:brightness-95 ${soft[t]}`}
    >
      <div className={`text-xs font-medium ${strong[t]}`}>
        {e.tipo}
        {e.hora ? ` · ${e.hora}` : ""}
      </div>
      <div className="text-sm font-medium">{e.titulo}</div>
      {e.detalhe && <div className={`text-xs ${e.atrasado ? "font-medium text-red" : "text-muted"}`}>{e.detalhe}</div>}
    </button>
  );
}
