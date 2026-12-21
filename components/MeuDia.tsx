"use client";

// "Meu dia": tela inicial de quem não tem o Início liberado. Monta os quadros a partir
// dos módulos que a pessoa pode ver: o montador vê agenda e produção; o vendedor vê
// orçamentos sem resposta; quem cuida do financeiro vê o que vence; e assim por diante.

import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Card, CardHead, Pill } from "./ui";
import { useConta, useDB } from "@/lib/store";
import { pode, vePagamentos } from "@/lib/permissoes";
import { addDias, brl, diffDias, DIAS_LONGOS, fmtDiaMes, fmtDiaSemana, haQuanto, hoje, parseIso, plural, saudacao } from "@/lib/format";
import { compraTone, dataPrevistaParcela, etapaTone, itensAgenda, materialAcabando, numeroFmt, pedidoAberto, pedidoAtrasado, situacaoCompra, situacaoParcela, textoEntrega, tipoTone } from "@/lib/regras";

function Linha({ href, children }: { href?: string; children: ReactNode }) {
  const cls = "-mx-2 flex items-center gap-3 rounded-md border-t border-line px-2 py-3";
  return href ? (
    <Link href={href} className={`${cls} hover:bg-surface-muted`}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

const Vazio = ({ children }: { children: ReactNode }) => <p className="border-t border-line py-3 text-sm text-muted">{children}</p>;

function quando(data: string, T: string) {
  const d = diffDias(T, data);
  if (d === 0) return "Hoje";
  if (d === 1) return "Amanhã";
  return fmtDiaSemana(data);
}

export function MeuDia() {
  const db = useDB();
  const { perfil } = useConta();
  const cfg = db.config;
  const T = hoje();
  const dia = parseIso(T);
  const ve = (m: Parameters<typeof pode>[1]) => pode(perfil, m);
  const nome = (id?: string) => db.clientes.find((c) => c.id === id)?.nome ?? "—";
  const primeiro = (perfil?.nome ?? "").split(" ")[0];

  // Agenda: hoje e os próximos 6 dias (compromissos e entregas).
  const agenda = ve("agenda") ? itensAgenda(db, T, addDias(T, 6), T) : [];
  const agendaHoje = agenda.filter((a) => a.data === T);

  // Produção: pedidos em aberto, atrasados primeiro.
  const abertos = ve("pedidos") ? db.pedidos.filter((p) => pedidoAberto(p, cfg)).sort((a, b) => a.entrega.localeCompare(b.entrega)) : [];
  const atrasados = abertos.filter((p) => pedidoAtrasado(p, cfg, T));
  const semana = abertos.filter((p) => p.entrega >= T && p.entrega <= addDias(T, 6));

  // Vendas: orçamentos enviados sem resposta (mais antigos primeiro) e rascunhos.
  const semResposta = ve("orcamentos") ? db.orcamentos.filter((o) => o.situacao === "Enviado").sort((a, b) => (a.enviadoEm ?? "").localeCompare(b.enviadoEm ?? "")) : [];
  const rascunhos = ve("orcamentos") ? db.orcamentos.filter((o) => o.situacao === "Rascunho") : [];

  // Financeiro: parcelas vencidas e dos próximos 7 dias.
  const parcelas = ve("recebimentos")
    ? db.parcelas
        .filter((x) => !x.recebidoEm)
        .map((x) => ({ x, data: dataPrevistaParcela(x, db) }))
        .filter(({ x, data }) => situacaoParcela(x, db, T) === "Vencido" || (data && data <= addDias(T, 7)))
        .sort((a, b) => (a.data ?? "").localeCompare(b.data ?? ""))
    : [];
  const vencidas = parcelas.filter(({ x }) => situacaoParcela(x, db, T) === "Vencido");

  // Estoque e compras.
  const acabando = ve("estoque") ? db.materiais.filter(materialAcabando) : [];
  const aReceber = ve("compras") ? db.compras.filter((c) => situacaoCompra(c) !== "Recebida").sort((a, b) => (a.previsao || a.data).localeCompare(b.previsao || b.data)) : [];

  const resumo = [
    ve("agenda") && (agendaHoje.length ? plural(agendaHoje.length, "compromisso hoje", "compromissos hoje") : "nada marcado para hoje"),
    ve("pedidos") && atrasados.length > 0 && plural(atrasados.length, "pedido atrasado", "pedidos atrasados"),
    ve("orcamentos") && semResposta.length > 0 && plural(semResposta.length, "orçamento sem resposta", "orçamentos sem resposta"),
    ve("recebimentos") && vencidas.length > 0 && plural(vencidas.length, "parcela vencida", "parcelas vencidas"),
    ve("estoque") && acabando.length > 0 && plural(acabando.length, "material acabando", "materiais acabando"),
  ].filter(Boolean) as string[];

  const acoes = [
    ve("orcamentos") && { href: "/orcamentos/novo", label: "Novo orçamento" },
    ve("pedidos") && vePagamentos(perfil) && { href: "/pedidos/novo", label: "Novo pedido" },
    ve("compras") && { href: "/compras/nova", label: "Nova compra" },
  ].filter(Boolean) as { href: string; label: string }[];

  const quadros: ReactNode[] = [];

  if (ve("agenda"))
    quadros.push(
      <Card key="agenda">
        <CardHead title="Sua agenda" sub="Hoje e os próximos 6 dias" action="Abrir agenda" href="/agenda" />
        {agenda.length === 0 && <Vazio>Nada marcado para os próximos dias.</Vazio>}
        {agenda.slice(0, 8).map((e) => (
          <Linha key={e.key} href={e.href && ve("pedidos") ? e.href : undefined}>
            <div className="w-[72px] shrink-0 text-[13px] md:text-sm">
              <div className={`font-medium ${e.data === T ? "text-accent" : ""}`}>{quando(e.data, T)}</div>
              <div className="text-muted">{e.hora}</div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{e.titulo}</div>
              <div className="truncate text-[13px] text-muted">{e.detalhe}</div>
            </div>
            <Pill tone={tipoTone[e.tipo]}>{e.tipo}</Pill>
          </Linha>
        ))}
      </Card>,
    );

  if (ve("pedidos"))
    quadros.push(
      <Card key="producao">
        <CardHead title="Produção" sub={semana.length ? `${plural(semana.length, "entrega", "entregas")} nesta semana` : "Pedidos em andamento"} action="Ver pedidos" href="/pedidos" />
        {abertos.length === 0 && <Vazio>Nenhum pedido em andamento.</Vazio>}
        {abertos.slice(0, 6).map((p) => {
          const atr = pedidoAtrasado(p, cfg, T);
          return (
            <Linha key={p.id} href={`/pedidos/${p.id}`}>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">
                  Nº {numeroFmt(p.numero)} · {p.titulo}
                </div>
                <div className="truncate text-[13px] text-muted">{nome(p.clienteId)}</div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <Pill tone={etapaTone(p.etapa, cfg)}>{p.etapa}</Pill>
                <span className={`text-[13px] ${atr ? "font-medium text-red" : "text-muted"}`}>{textoEntrega(p, cfg, fmtDiaSemana, T)}</span>
              </div>
            </Linha>
          );
        })}
      </Card>,
    );

  if (ve("orcamentos"))
    quadros.push(
      <Card key="vendas">
        <CardHead title="Orçamentos sem resposta" sub={rascunhos.length ? `${plural(rascunhos.length, "rascunho", "rascunhos")} para terminar` : "Hora de fazer o follow-up"} action="Ver todos" href="/orcamentos" />
        {semResposta.length === 0 && <Vazio>Nenhum orçamento aguardando resposta.</Vazio>}
        {semResposta.slice(0, 6).map((o) => (
          <Linha key={o.id} href={`/orcamentos/${o.id}`}>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{nome(o.clienteId)}</div>
              <div className="truncate text-[13px] text-muted">
                {o.titulo} · enviado {o.enviadoEm ? haQuanto(o.enviadoEm, T) : ""}
              </div>
            </div>
            <div className="shrink-0 text-[15px] font-medium">{brl(o.valor)}</div>
          </Linha>
        ))}
      </Card>,
    );

  if (ve("recebimentos"))
    quadros.push(
      <Card key="receber">
        <CardHead title="A receber" sub="Vencidas e dos próximos 7 dias" action="Recebimentos" href="/recebimentos" />
        {parcelas.length === 0 && <Vazio>Nada vencendo nos próximos dias.</Vazio>}
        {parcelas.slice(0, 6).map(({ x, data }) => {
          const p = db.pedidos.find((y) => y.id === x.pedidoId);
          const venc = situacaoParcela(x, db, T) === "Vencido";
          return (
            <Linha key={x.id} href="/recebimentos">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{nome(p?.clienteId)}</div>
                <div className="truncate text-[13px] text-muted">{x.descricao}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[15px] font-medium">{brl(x.valor)}</div>
                <div className={`text-[13px] ${venc ? "font-medium text-red" : "text-muted"}`}>{data ? (venc ? `Venceu ${fmtDiaMes(data)}` : quando(data, T)) : "Na entrega"}</div>
              </div>
            </Linha>
          );
        })}
      </Card>,
    );

  if (ve("estoque"))
    quadros.push(
      <Card key="estoque">
        <CardHead title="Materiais acabando" sub="Abaixo do estoque mínimo" action="Ver estoque" href="/estoque" />
        {acabando.length === 0 && <Vazio>Nenhum material abaixo do mínimo.</Vazio>}
        {acabando.slice(0, 6).map((m) => (
          <Linha key={m.id} href={`/estoque?abrir=${m.id}`}>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{m.nome}</div>
              <div className="truncate text-[13px] text-muted">{m.detalhe}</div>
            </div>
            <div className="shrink-0 text-right text-[13px]">
              <div className="font-medium text-red">
                {String(m.qtd).replace(".", ",")} {m.un}
              </div>
              <div className="text-muted">mín. {String(m.minimo).replace(".", ",")}</div>
            </div>
          </Linha>
        ))}
      </Card>,
    );

  if (ve("compras"))
    quadros.push(
      <Card key="compras">
        <CardHead title="Compras a receber" action="Ver compras" href="/compras" />
        {aReceber.length === 0 && <Vazio>Nenhuma compra aguardando entrega.</Vazio>}
        {aReceber.slice(0, 5).map((c) => {
          const forn = db.fornecedores.find((f) => f.id === c.fornecedorId);
          const s = situacaoCompra(c);
          return (
            <Linha key={c.id} href={`/compras?abrir=${c.id}`}>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{forn?.nome ?? "Fornecedor"}</div>
                <div className="truncate text-[13px] text-muted">
                  Compra Nº {numeroFmt(c.numero)}
                  {c.previsao ? ` · previsão ${quando(c.previsao, T).toLowerCase()}` : ""}
                </div>
              </div>
              <Pill tone={compraTone[s]}>{s}</Pill>
            </Linha>
          );
        })}
      </Card>,
    );

  // Duas colunas no computador: alterna os quadros para equilibrar.
  const esquerda = quadros.filter((_, i) => i % 2 === 0);
  const direita = quadros.filter((_, i) => i % 2 === 1);

  return (
    <>
      <header className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <p className="pr-[108px] text-sm text-muted first-letter:uppercase md:pr-0">
            {DIAS_LONGOS[dia.getDay()]}, {fmtDiaMes(T)}
            {perfil?.cargo ? ` · ${perfil.cargo}` : ""}
          </p>
          <h1 className="text-[30px] font-medium tracking-[-0.015em] md:text-[34px]">
            {saudacao()}
            {primeiro ? `, ${primeiro}` : ""}
          </h1>
          {resumo.length > 0 && <p className="pt-1 text-[15px] text-muted first-letter:uppercase">{resumo.join(" · ")}.</p>}
        </div>
        {acoes.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 md:flex md:flex-row-reverse">
            {acoes.map((a, i) => (
              <Button key={a.href} href={a.href} variant={i === 0 ? "primary" : "secondary"}>
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </header>

      {quadros.length === 0 ? (
        <Card>
          <p className="text-[15px] text-muted">Nenhum módulo liberado para você ainda. Peça ao administrador para liberar o que você usa no dia a dia.</p>
        </Card>
      ) : quadros.length === 1 ? (
        quadros
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-4">{esquerda}</div>
          <div className="flex flex-col gap-4">{direita}</div>
        </div>
      )}
    </>
  );
}
