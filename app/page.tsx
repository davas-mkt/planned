"use client";

import Link from "next/link";
import { Button, Card, CardHead, KpiGrid, Pill } from "@/components/ui";
import { useConta, useDB } from "@/lib/store";
import { pode } from "@/lib/permissoes";
import { MeuDia } from "@/components/MeuDia";
import { addDias, brl, DIAS_LONGOS, diffDias, fmtDiaMes, fmtDiaSemana, haQuanto, hoje, inicioSemana, parseIso, plural, saudacao } from "@/lib/format";
import { dataPrevistaParcela, etapaTone, itensAgenda, pedidoAberto, pedidoAtrasado, situacaoParcela, textoEntrega } from "@/lib/regras";

/** Quem tem o Início liberado vê o painel completo; os demais veem o "Meu dia". */
export default function Inicio() {
  const { perfil } = useConta();
  return pode(perfil, "inicio") ? <Painel /> : <MeuDia />;
}

function Painel() {
  const db = useDB();
  const cfg = db.config;
  const T = hoje();
  const dia = parseIso(T);
  const nome = (id: string) => db.clientes.find((c) => c.id === id)?.nome ?? "—";

  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg)).sort((a, b) => a.entrega.localeCompare(b.entrega));
  const atrasados = abertos.filter((p) => pedidoAtrasado(p, cfg, T));
  const fimSemana = addDias(inicioSemana(T), 6);
  const entregasSemana = abertos.filter((p) => p.entrega >= T && p.entrega <= fimSemana);
  const proxima = abertos.find((p) => p.entrega >= T);
  const semResposta = db.orcamentos.filter((o) => o.situacao === "Enviado").sort((a, b) => (a.enviadoEm ?? "").localeCompare(b.enviadoEm ?? ""));
  const pendentes = db.parcelas.filter((x) => !x.recebidoEm).sort((a, b) => dataPrevistaParcela(a, db).localeCompare(dataPrevistaParcela(b, db)));
  const vencidas = pendentes.filter((x) => situacaoParcela(x, db, T) === "Vencido");
  const agenda = itensAgenda(db, T, addDias(T, 6), T).filter((i) => i.tipo !== "Entrega").slice(0, 4);
  const pedidoDe = (id: string) => db.pedidos.find((p) => p.id === id);

  return (
    <>
      <header className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <div className="mb-3 flex items-center pr-[108px] md:hidden">
            <span className="flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/horizontal-principal.png" alt={cfg.nome} width={720} height={115} className="h-auto w-[124px] dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/horizontal-claro.png" alt="" width={720} height={115} className="hidden h-auto w-[124px] dark:block" />
            </span>
            <span className="text-[13px] text-muted">{fmtDiaSemana(T)}</span>
          </div>
          <p className="hidden text-sm text-muted md:block first-letter:uppercase">
            {DIAS_LONGOS[dia.getDay()]}, {fmtDiaMes(T)}
          </p>
          <h1 className="text-[30px] font-medium tracking-[-0.015em] md:text-[34px]">{saudacao()}</h1>
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:flex md:flex-row-reverse">
          <Button href="/orcamentos/novo">Novo orçamento</Button>
          <Button variant="secondary" href="/pedidos/novo">
            Novo pedido
          </Button>
        </div>
      </header>

      <KpiGrid
        items={[
          { label: "Pedidos em andamento", value: String(abertos.length), note: atrasados.length ? plural(atrasados.length, "atrasado", "atrasados") : "Nenhum atrasado", alert: atrasados.length > 0 },
          { label: "Entregas esta semana", value: String(entregasSemana.length), note: proxima ? `Próxima: ${fmtDiaSemana(proxima.entrega).toLowerCase()}` : "Nenhuma prevista" },
          { label: "Orçamentos sem resposta", value: String(semResposta.length), note: `${brl(semResposta.reduce((s, o) => s + o.valor, 0))} em aberto` },
          {
            label: "A receber",
            value: brl(pendentes.reduce((s, x) => s + x.valor, 0)),
            note: vencidas.length ? `${brl(vencidas.reduce((s, x) => s + x.valor, 0))} vencido` : "Nada vencido",
            alert: vencidas.length > 0,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_392px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Entregas e prazos" action="Ver pedidos" href="/pedidos" />
            <div className="hidden grid-cols-[minmax(0,1fr)_150px_170px] gap-4 py-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase md:grid">
              <span>Cliente e móvel</span>
              <span>Etapa</span>
              <span className="text-right">Entrega</span>
            </div>
            {abertos.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum pedido em andamento.</p>}
            {abertos.slice(0, 5).map((p) => {
              const atr = pedidoAtrasado(p, cfg, T);
              return (
                <Link
                  key={p.id}
                  href={`/pedidos/${p.id}`}
                  className="-mx-2 flex items-center gap-4 rounded-md border-t border-line px-2 py-3 hover:bg-surface-muted md:grid md:grid-cols-[minmax(0,1fr)_150px_170px] md:py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{nome(p.clienteId)}</div>
                    <div className="truncate text-[13px] text-muted md:text-sm">{p.titulo}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 md:contents">
                    <div>
                      <Pill tone={etapaTone(p.etapa, cfg)}>{p.etapa}</Pill>
                    </div>
                    <div className={`text-right text-[13px] md:text-sm ${atr ? "font-medium text-red" : ""}`}>{textoEntrega(p, cfg, fmtDiaSemana, T)}</div>
                  </div>
                </Link>
              );
            })}
          </Card>

          <Card>
            <CardHead title="Agenda da semana" action="Abrir agenda" href="/agenda" />
            {agenda.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nada marcado para os próximos dias.</p>}
            {agenda.map((e) => (
              <div key={e.key} className="flex items-center gap-5 border-t border-line py-3 md:py-3.5">
                <div className="w-[72px] shrink-0 text-[13px] md:w-[84px] md:text-sm">
                  <div className="font-medium">{e.data === T ? "Hoje" : diffDias(T, e.data) === 1 ? "Amanhã" : fmtDiaSemana(e.data)}</div>
                  <div className="text-muted">{e.hora}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-medium">{e.tipo}</div>
                  <div className="truncate text-[13px] text-muted md:text-sm">{[e.detalhe, e.titulo !== e.tipo ? e.titulo.toLowerCase() : ""].filter(Boolean).join(" · ")}</div>
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Orçamentos sem resposta" action="Ver todos" href="/orcamentos" />
            {semResposta.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum aguardando resposta.</p>}
            {semResposta.map((o) => (
              <Link key={o.id} href={`/orcamentos/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-md border-t border-line px-2 py-3 hover:bg-surface-muted">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium">{nome(o.clienteId)}</div>
                  <div className="truncate text-[13px] text-muted">
                    {o.titulo} · enviado {o.enviadoEm ? haQuanto(o.enviadoEm, T) : ""}
                  </div>
                </div>
                <div className="text-[15px] font-medium">{brl(o.valor)}</div>
              </Link>
            ))}
          </Card>

          <Card>
            <CardHead title="Pagamentos pendentes" action="Recebimentos" href="/recebimentos" />
            {pendentes.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nada a receber.</p>}
            {pendentes.slice(0, 4).map((x) => {
              const p = pedidoDe(x.pedidoId);
              const venc = situacaoParcela(x, db, T) === "Vencido";
              return (
                <Link key={x.id} href={p ? `/pedidos/${p.id}` : "/recebimentos"} className="-mx-2 flex items-center gap-3 rounded-md border-t border-line px-2 py-3 hover:bg-surface-muted">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{p ? nome(p.clienteId) : "—"}</div>
                    <div className="text-[13px] text-muted">{x.descricao}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[15px] font-medium">{brl(x.valor)}</div>
                    <div className={`text-[13px] ${venc ? "font-medium text-red" : "text-muted"}`}>
                      {x.vencimento ? `${venc ? "Venceu" : "Vence"} ${fmtDiaSemana(x.vencimento).split(", ")[1]}` : "Na entrega"}
                    </div>
                  </div>
                </Link>
              );
            })}
          </Card>
        </div>
      </div>
    </>
  );
}
