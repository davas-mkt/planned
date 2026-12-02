import { Button, Card, CardHead, KpiGrid, Pill } from "@/components/ui";
import { agendaHoje, etapaTone, orcamentos, pedidos, recebimentos, resumoInicio } from "@/lib/data";

export default function Inicio() {
  const entregas = pedidos.slice(0, 5);
  const semResposta = orcamentos.filter((o) => o.situacao === "Enviado");
  const pendentes = recebimentos.filter((r) => r.situacao !== "Recebido").slice(0, 3);

  return (
    <>
      <header className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <div className="mb-3 flex items-center md:hidden">
            <span className="flex-1 text-xl font-medium tracking-[-0.01em]">Planned</span>
            <span className="text-[13px] text-muted">Qua, 2 de dezembro</span>
          </div>
          <p className="hidden text-sm text-muted md:block">Quarta-feira, 2 de dezembro</p>
          <h1 className="text-[30px] font-medium tracking-[-0.015em] md:text-[34px]">Bom dia</h1>
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:flex md:flex-row-reverse">
          <Button>Novo orçamento</Button>
          <Button variant="secondary">Novo pedido</Button>
        </div>
      </header>

      <KpiGrid items={resumoInicio} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_392px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Entregas e prazos" action="Ver pedidos" href="/pedidos" />
            <div className="hidden grid-cols-[minmax(0,1fr)_150px_170px] gap-4 py-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase md:grid">
              <span>Cliente e móvel</span>
              <span>Etapa</span>
              <span className="text-right">Entrega</span>
            </div>
            {entregas.map((p) => (
              <div key={p.n} className="flex items-center gap-4 border-t border-line py-3 md:grid md:grid-cols-[minmax(0,1fr)_150px_170px] md:py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium">{p.cliente}</div>
                  <div className="truncate text-[13px] text-muted md:text-sm">{p.movel}</div>
                </div>
                <div className="flex flex-col items-end gap-1.5 md:contents">
                  <div>
                    <Pill tone={etapaTone[p.etapa]}>{p.etapa}</Pill>
                  </div>
                  <div className={`text-right text-[13px] md:text-sm ${p.atrasado ? "font-medium text-red" : ""}`}>{p.entrega}</div>
                </div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead title="Agenda da semana" action="Abrir agenda" href="/agenda" />
            {agendaHoje.map((e) => (
              <div key={e.dia} className="flex items-center gap-5 border-t border-line py-3 md:py-3.5">
                <div className="w-[72px] shrink-0 text-[13px] md:w-[84px] md:text-sm">
                  <div className="font-medium">{e.dia}</div>
                  <div className="text-muted">{e.hora}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-medium">{e.tipo}</div>
                  <div className="truncate text-[13px] text-muted md:text-sm">{e.quem}</div>
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Orçamentos sem resposta" action="Ver todos" href="/orcamentos" />
            {semResposta.map((o) => (
              <div key={o.n} className="flex items-center gap-3 border-t border-line py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium">{o.cliente}</div>
                  <div className="truncate text-[13px] text-muted">
                    {o.movel} · {o.dias}
                  </div>
                </div>
                <div className="text-[15px] font-medium">{o.valor}</div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead title="Pagamentos pendentes" action="Recebimentos" href="/recebimentos" />
            {pendentes.map((r) => (
              <div key={r.cliente} className="flex items-center gap-3 border-t border-line py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium">{r.cliente}</div>
                  <div className="text-[13px] text-muted">{r.parcela === "Pagamento final" ? r.parcela : `Parcela ${r.parcela}`}</div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-medium">{r.valor}</div>
                  <div className={`text-[13px] ${r.situacao === "Vencido" ? "font-medium text-red" : "text-muted"}`}>
                    {r.situacao === "Vencido" ? `Venceu ${r.venc}` : r.venc === "Na entrega" ? r.venc : `Vence ${r.venc}`}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
