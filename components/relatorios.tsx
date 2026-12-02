"use client";

// Relatórios de cada módulo. Usados na tela Relatórios (uma aba por módulo)
// e na aba "Relatório" dentro de cada módulo.

import { Card, CardHead, Colunas, HBar, KpiGrid } from "./ui";
import { useDB } from "@/lib/store";
import { addDias, addMeses, brl, DIAS, diffDias, fmtDataCompleta, fmtMes, hoje, MESES_CURTOS, mesDe, numStr, parseIso, pct, plural } from "@/lib/format";
import { custoOrcamento, etapaTone, margem, materialAcabando, pedidoAberto, pedidoAtrasado, situacaoCompra, situacaoParcela, valorCompra } from "@/lib/regras";

export type PropsRelatorio = {
  /** Quantos meses o período cobre (contando o mês final). */
  meses?: number;
  /** Último mês do período, "AAAA-MM". Padrão: mês atual. */
  ate?: string;
  /** Período personalizado: datas "AAAA-MM-DD". Quando vem, ignora `meses` e `ate`. */
  de?: string;
  fimEm?: string;
};

/** Meses do período e as datas de início e fim, para comparar com datas "AAAA-MM-DD". */
function periodo({ meses = 6, ate, de, fimEm }: PropsRelatorio) {
  let inicio: string;
  let fim: string;
  let rotulo: string;
  if (de && fimEm) {
    [inicio, fim] = de <= fimEm ? [de, fimEm] : [fimEm, de];
    rotulo = `${fmtDataCompleta(inicio)} a ${fmtDataCompleta(fim)}`;
  } else {
    const fimMes = ate ?? mesDe(hoje());
    inicio = `${mesDe(addMeses(`${fimMes}-01`, 1 - meses))}-01`;
    fim = addDias(addMeses(`${fimMes}-01`, 1), -1);
    rotulo = meses === 1 ? fmtMes(fimMes) : `Últimos ${meses} meses`;
  }
  const lista: string[] = [];
  for (let m = mesDe(inicio); m <= mesDe(fim); m = mesDe(addMeses(`${m}-01`, 1))) lista.push(m);
  const dentro = (d?: string | null) => !!d && d >= inicio && d <= fim;
  // Com mais de 12 meses, o ano entra no rótulo para não repetir "Dez".
  const nomeMes = (m: string) => (lista.length > 12 ? `${curto(m)}/${m.slice(2, 4)}` : curto(m));
  return { lista, inicio, fim, dias: diffDias(inicio, fim) + 1, dentro, rotulo, nomeMes, atual: mesDe(hoje()) };
}

const curto = (m: string) => MESES_CURTOS[Number(m.slice(5)) - 1];
const mil = (v: number) => (v >= 1000 ? `${numStr(Math.round(v / 100) / 10)} mil` : brl(v));
const contar = <T,>(xs: T[], chave: (x: T) => string, valor: (x: T) => number = () => 1) => {
  const m = new Map<string, number>();
  xs.forEach((x) => m.set(chave(x), (m.get(chave(x)) ?? 0) + valor(x)));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

function Barras({ itens, fmt = (n: number) => String(n), cor = "var(--ink)", vazio }: { itens: [string, number][]; fmt?: (n: number) => string; cor?: string | ((rotulo: string) => string); vazio: string }) {
  const max = Math.max(1, ...itens.map(([, v]) => v));
  if (itens.length === 0) return <p className="text-sm text-muted">{vazio}</p>;
  return (
    <>
      {itens.map(([r, v]) => (
        <HBar key={r} label={r} value={v} max={max} text={fmt(v)} color={typeof cor === "function" ? cor(r) : cor} />
      ))}
    </>
  );
}

function Linhas({ itens, vazio }: { itens: { a: string; b?: string; c: string }[]; vazio: string }) {
  if (itens.length === 0) return <p className="border-t border-line py-3 text-sm text-muted">{vazio}</p>;
  return (
    <>
      {itens.map((x) => (
        <div key={x.a} className="flex items-center gap-3 border-t border-line py-3 text-[15px]">
          <span className="min-w-0 flex-1 truncate">{x.a}</span>
          {x.b && <span className="text-sm text-muted">{x.b}</span>}
          <span className="w-[96px] text-right font-medium">{x.c}</span>
        </div>
      ))}
    </>
  );
}

/* ---------- Geral ---------- */

export function RelatorioGeral(props: PropsRelatorio) {
  const db = useDB();
  const cfg = db.config;
  const P = periodo(props);
  // Período anterior do mesmo tamanho, para comparar o faturamento.
  const inicioAnt = addDias(P.inicio, -P.dias);

  const recebido = (de: string, ate: string) => db.parcelas.filter((x) => x.recebidoEm && x.recebidoEm >= de && x.recebidoEm < ate).reduce((s, x) => s + x.valor, 0);
  const fat = db.parcelas.filter((x) => P.dentro(x.recebidoEm)).reduce((s, x) => s + x.valor, 0);
  const fatAnt = recebido(inicioAnt, P.inicio);
  const varFat = fatAnt > 0 ? (fat - fatAnt) / fatAnt : 0;

  const aprovados = db.orcamentos.filter((o) => o.situacao === "Aprovado" && P.dentro(o.respondidoEm));
  const margemMedia = aprovados.length ? aprovados.reduce((s, o) => s + margem(o.valor, custoOrcamento(o)), 0) / aprovados.length : 0;
  const entregues = db.pedidos.filter((p) => P.dentro(p.entregueEm));
  const tempo = entregues.length ? Math.round(entregues.reduce((s, p) => s + diffDias(p.criadoEm, p.entregueEm!), 0) / entregues.length) : 0;
  const comAtraso = entregues.filter((p) => p.entregueEm! > p.entrega).length;
  const enviados = db.orcamentos.filter((o) => P.dentro(o.enviadoEm));
  const nA = enviados.filter((o) => o.situacao === "Aprovado").length;
  const nR = enviados.filter((o) => o.situacao === "Recusado").length;
  const nS = enviados.filter((o) => o.situacao === "Enviado").length;
  const motivo = contar(
    enviados.filter((o) => o.motivoRecusa),
    (o) => o.motivoRecusa!,
  )[0];

  const porMes = P.lista.map((m) => ({ label: P.nomeMes(m), valor: db.parcelas.filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === m).reduce((s, x) => s + x.valor, 0), parcial: m === P.atual }));
  const melhor = porMes.filter((m) => !m.parcial).sort((a, b) => b.valor - a.valor)[0]?.label;
  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg));
  const etapas = cfg.etapas.slice(0, -1).map((e): [string, number] => [e, abertos.filter((p) => p.etapa === e).length]);
  const materiais = contar(
    db.movimentacoes.filter((x) => x.tipo === "Uso" && P.dentro(x.data)),
    (x) => x.materialId,
    (x) => -x.qtd,
  )
    .map(([id, q]) => ({ m: db.materiais.find((x) => x.id === id), q }))
    .filter((x) => x.m)
    .map(({ m, q }) => ({ m: m!, q, v: q * m!.custo }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5);

  return (
    <>
      <KpiGrid
        items={[
          { label: "Faturamento", value: brl(fat), note: fatAnt > 0 ? `${varFat >= 0 ? "+" : ""}${pct(varFat)} sobre o período anterior` : "Valor recebido no período" },
          { label: "Margem média", value: aprovados.length ? pct(margemMedia) : "—", note: "Dos orçamentos aprovados" },
          { label: "Pedidos entregues", value: String(entregues.length), note: `Tempo médio: ${tempo} dias` },
          { label: "Taxa de aprovação", value: nA + nR ? pct(nA / (nA + nR)) : "—", note: `${nA} de ${nA + nR} respondidos` },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <CardHead title="Faturamento por mês" sub="Valor recebido em cada mês" />
          <Colunas dados={porMes} destaque={melhor} fmt={mil} />
          <p className="pt-3 text-xs text-muted">
            {[P.lista.includes(P.atual) ? `${curto(P.atual)} em andamento` : "", melhor ? `melhor mês: ${melhor}` : ""].filter(Boolean).join(" · ")}
          </p>
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Orçamentos" sub={`${enviados.length} enviados no período`} />
          <HBar label="Aprovados" value={nA} max={enviados.length} text={String(nA)} color="var(--green)" />
          <HBar label="Recusados" value={nR} max={enviados.length} text={String(nR)} color="var(--red)" />
          <HBar label="Sem resposta" value={nS} max={enviados.length} text={String(nS)} color="var(--subtle)" />
          <div className="border-t border-line pt-4">
            <p className="text-[13px] text-muted">Motivo mais comum de recusa</p>
            <p className="text-[15px] font-medium">{motivo ? `${motivo[0]} (${motivo[1]})` : "Nenhuma recusa no período"}</p>
          </div>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Pedidos por etapa" sub="Situação hoje" />
          <Barras itens={etapas} cor={(e) => (etapaTone(e, cfg) === "green" ? "var(--green)" : "var(--accent)")} vazio="Nenhum pedido em andamento." />
          <div className="flex border-t border-line pt-4 text-sm">
            <span className="flex-1 text-muted">Entregues com atraso no período</span>
            <span className={`font-medium ${comAtraso ? "text-red" : ""}`}>
              {comAtraso} de {entregues.length}
            </span>
          </div>
        </Card>
        <Card>
          <CardHead title="Materiais mais usados" sub="Saída do estoque no período" />
          <Linhas itens={materiais.map(({ m, q, v }) => ({ a: m.nome, b: `${numStr(q)} ${m.un}`, c: brl(v) }))} vazio="Nenhum uso registrado." />
        </Card>
      </div>
    </>
  );
}

/* ---------- Orçamentos ---------- */

export function RelatorioOrcamentos(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const enviados = db.orcamentos.filter((o) => P.dentro(o.enviadoEm));
  const aprov = db.orcamentos.filter((o) => o.situacao === "Aprovado" && P.dentro(o.respondidoEm));
  const nA = enviados.filter((o) => o.situacao === "Aprovado").length;
  const nR = enviados.filter((o) => o.situacao === "Recusado").length;
  const nS = enviados.filter((o) => o.situacao === "Enviado").length;
  const aguardando = db.orcamentos.filter((o) => o.situacao === "Enviado");
  const valorAprov = aprov.reduce((s, o) => s + o.valor, 0);
  const porMes = P.lista.map((m) => ({ label: P.nomeMes(m), valor: aprov.filter((o) => mesDe(o.respondidoEm!) === m).reduce((s, o) => s + o.valor, 0), parcial: m === P.atual }));
  const motivos = contar(
    enviados.filter((o) => o.motivoRecusa),
    (o) => o.motivoRecusa!,
  );
  const tempoResp = enviados.filter((o) => o.respondidoEm && o.enviadoEm);
  const diasResp = tempoResp.length ? Math.round(tempoResp.reduce((s, o) => s + diffDias(o.enviadoEm!, o.respondidoEm!), 0) / tempoResp.length) : 0;
  return (
    <>
      <KpiGrid
        items={[
          { label: "Enviados", value: String(enviados.length), note: P.rotulo },
          { label: "Aprovados", value: brl(valorAprov), note: plural(aprov.length, "orçamento", "orçamentos") },
          { label: "Taxa de aprovação", value: nA + nR ? pct(nA / (nA + nR)) : "—", note: `Resposta em ${diasResp} dias, em média` },
          { label: "Aguardando resposta", value: String(aguardando.length), note: `${brl(aguardando.reduce((s, o) => s + o.valor, 0))} em aberto` },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <CardHead title="Valor aprovado por mês" sub={P.rotulo} />
          <Colunas dados={porMes} fmt={mil} />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Respostas" sub={`${enviados.length} enviados no período`} />
          <HBar label="Aprovados" value={nA} max={enviados.length} text={String(nA)} color="var(--green)" />
          <HBar label="Recusados" value={nR} max={enviados.length} text={String(nR)} color="var(--red)" />
          <HBar label="Sem resposta" value={nS} max={enviados.length} text={String(nS)} color="var(--subtle)" />
          <div className="border-t border-line pt-4">
            <p className="pb-2 text-[13px] text-muted">Motivos de recusa</p>
            {motivos.length === 0 && <p className="text-sm text-muted">Nenhuma recusa no período.</p>}
            {motivos.map(([m, q]) => (
              <div key={m} className="flex py-1 text-[15px]">
                <span className="flex-1">{m}</span>
                <span className="font-medium">{q}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

/* ---------- Pedidos ---------- */

export function RelatorioPedidos(props: PropsRelatorio) {
  const db = useDB();
  const cfg = db.config;
  const P = periodo(props);
  const entregues = db.pedidos.filter((p) => P.dentro(p.entregueEm));
  const comAtraso = entregues.filter((p) => p.entregueEm! > p.entrega);
  const tempo = entregues.length ? Math.round(entregues.reduce((s, p) => s + diffDias(p.criadoEm, p.entregueEm!), 0) / entregues.length) : 0;
  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg));
  const atrasados = abertos.filter((p) => pedidoAtrasado(p, cfg));
  const porEtapa = cfg.etapas.slice(0, -1).map((e): [string, number] => [e, abertos.filter((p) => p.etapa === e).length]);
  const porMes = P.lista.map((m) => ({ label: P.nomeMes(m), valor: entregues.filter((p) => mesDe(p.entregueEm!) === m).length, parcial: m === P.atual }));
  const maiores = [...entregues].sort((a, b) => b.valor - a.valor).slice(0, 5);
  const nome = (id: string) => db.clientes.find((c) => c.id === id)?.nome ?? "—";
  return (
    <>
      <KpiGrid
        items={[
          { label: "Em andamento", value: String(abertos.length), note: atrasados.length ? plural(atrasados.length, "atrasado", "atrasados") : brl(abertos.reduce((s, p) => s + p.valor, 0)), alert: atrasados.length > 0 },
          { label: "Entregues", value: String(entregues.length), note: brl(entregues.reduce((s, p) => s + p.valor, 0)) },
          { label: "Tempo médio", value: `${tempo} dias`, note: "Da aprovação à entrega" },
          { label: "Entregues com atraso", value: String(comAtraso.length), note: entregues.length ? `${pct(comAtraso.length / entregues.length)} das entregas` : "—", alert: comAtraso.length > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Pedidos por etapa" sub="Situação hoje" />
          <Barras itens={porEtapa} cor={(e) => (etapaTone(e, cfg) === "green" ? "var(--green)" : "var(--accent)")} vazio="Nenhum pedido em andamento." />
        </Card>
        <Card>
          <CardHead title="Entregas por mês" sub="Quantidade de pedidos entregues" />
          <Colunas dados={porMes} fmt={(v) => String(v)} />
        </Card>
      </div>
      <Card>
        <CardHead title="Maiores pedidos entregues" sub={P.rotulo} />
        <Linhas itens={maiores.map((p) => ({ a: `${nome(p.clienteId)} · ${p.titulo}`, c: brl(p.valor) }))} vazio="Nenhum pedido entregue no período." />
      </Card>
    </>
  );
}

/* ---------- Clientes ---------- */

export function RelatorioClientes(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const pedidos = db.pedidos.filter((p) => P.dentro(p.criadoEm));
  const porCliente = contar(
    pedidos,
    (p) => p.clienteId,
    (p) => p.valor,
  );
  const novos = db.clientes.filter((c) => P.dentro(c.criadoEm));
  const recorrentes = db.clientes.filter((c) => db.pedidos.filter((p) => p.clienteId === c.id).length > 1);
  const ticket = porCliente.length ? porCliente.reduce((s, [, v]) => s + v, 0) / porCliente.length : 0;
  const bairros = contar(
    pedidos,
    (p) => db.clientes.find((c) => c.id === p.clienteId)?.bairro || "Sem bairro",
    (p) => p.valor,
  ).slice(0, 6);
  const nome = (id: string) => db.clientes.find((c) => c.id === id)?.nome ?? "—";
  const nPed = (id: string) => pedidos.filter((p) => p.clienteId === id).length;
  return (
    <>
      <KpiGrid
        items={[
          { label: "Clientes cadastrados", value: String(db.clientes.length), note: `${novos.length} novos no período` },
          { label: "Compraram no período", value: String(porCliente.length), note: plural(pedidos.length, "pedido", "pedidos") },
          { label: "Valor médio por cliente", value: brl(Math.round(ticket)), note: "Soma dos pedidos no período" },
          { label: "Voltaram a comprar", value: String(recorrentes.length), note: db.clientes.length ? `${pct(recorrentes.length / db.clientes.length)} dos clientes` : "—" },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Clientes que mais compraram" sub={P.rotulo} />
          <Linhas itens={porCliente.slice(0, 8).map(([id, v]) => ({ a: nome(id), b: plural(nPed(id), "pedido", "pedidos"), c: brl(v) }))} vazio="Nenhum pedido no período." />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Pedidos por bairro" sub="Valor dos pedidos no período" />
          <Barras itens={bairros} fmt={brl} vazio="Nenhum pedido no período." />
        </Card>
      </div>
    </>
  );
}

/* ---------- Recebimentos ---------- */

export function RelatorioRecebimentos(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const recebidas = db.parcelas.filter((x) => P.dentro(x.recebidoEm));
  const total = recebidas.reduce((s, x) => s + x.valor, 0);
  const porMes = P.lista.map((m) => ({ label: P.nomeMes(m), valor: recebidas.filter((x) => mesDe(x.recebidoEm!) === m).reduce((s, x) => s + x.valor, 0), parcial: m === P.atual }));
  const formas = contar(
    recebidas,
    (x) => x.forma,
    (x) => x.valor,
  );
  const pend = db.parcelas.filter((x) => !x.recebidoEm);
  const venc = pend.filter((x) => situacaoParcela(x, db) === "Vencido");
  const soma = (xs: typeof pend) => xs.reduce((s, x) => s + x.valor, 0);
  return (
    <>
      <KpiGrid
        items={[
          { label: "Recebido", value: brl(total), note: plural(recebidas.length, "pagamento", "pagamentos"), positive: true },
          { label: "Média por mês", value: brl(total / P.lista.length), note: P.rotulo },
          { label: "A receber", value: brl(soma(pend)), note: plural(pend.length, "parcela", "parcelas") },
          { label: "Vencido", value: brl(soma(venc)), note: plural(venc.length, "parcela", "parcelas"), alert: venc.length > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <CardHead title="Recebido por mês" sub={P.rotulo} />
          <Colunas dados={porMes} fmt={mil} />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Por forma de pagamento" sub={`${brl(total)} no período`} />
          <Barras itens={formas} fmt={brl} vazio="Nada recebido no período." />
        </Card>
      </div>
    </>
  );
}

/* ---------- Agenda ---------- */

export function RelatorioAgenda(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const T = hoje();
  const comp = db.compromissos.filter((c) => P.dentro(c.data));
  const porTipo = contar(comp, (c) => c.tipo);
  const n = (t: string) => comp.filter((c) => c.tipo === t).length;
  const porDia = [1, 2, 3, 4, 5, 6, 0].map((d): [string, number] => [DIAS[d], comp.filter((c) => parseIso(c.data).getDay() === d).length]);
  const entregas = db.pedidos.filter((p) => P.dentro(p.entregueEm));
  const noPrazo = entregas.filter((p) => p.entregueEm! <= p.entrega).length;
  const proximos = db.compromissos.filter((c) => c.data >= T && diffDias(T, c.data) <= 7).length;
  const cores: Record<string, string> = { Instalação: "var(--green)", Medição: "var(--blue)", Visita: "var(--muted)" };
  return (
    <>
      <KpiGrid
        items={[
          { label: "Compromissos", value: String(comp.length), note: P.rotulo },
          { label: "Medições", value: String(n("Medição")), note: `${n("Visita")} visitas` },
          { label: "Instalações", value: String(n("Instalação")), note: `${proximos} compromissos nos próximos 7 dias` },
          { label: "Entregas no prazo", value: entregas.length ? pct(noPrazo / entregas.length) : "—", note: `${noPrazo} de ${entregas.length} entregas` },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Por tipo" sub={P.rotulo} />
          <Barras itens={porTipo} cor={(t) => cores[t] ?? "var(--ink)"} vazio="Nenhum compromisso no período." />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Por dia da semana" sub="Quando a agenda fica mais cheia" />
          <Barras itens={comp.length ? porDia : []} vazio="Nenhum compromisso no período." />
        </Card>
      </div>
    </>
  );
}

/* ---------- Financeiro ---------- */

export function RelatorioFinanceiro(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const T = hoje();
  const entradas = db.parcelas.filter((x) => P.dentro(x.recebidoEm));
  const pagas = db.despesas.filter((d) => P.dentro(d.pagoEm));
  const totE = entradas.reduce((s, x) => s + x.valor, 0);
  const totS = pagas.reduce((s, d) => s + d.valor, 0);
  const aPagar = db.despesas.filter((d) => !d.pagoEm);
  const vencidas = aPagar.filter((d) => d.vencimento < T);
  const porCat = contar(
    pagas,
    (d) => d.categoria,
    (d) => d.valor,
  );
  const linhas = P.lista.map((m) => ({
    m,
    e: db.parcelas.filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === m).reduce((s, x) => s + x.valor, 0),
    s: db.despesas.filter((d) => d.pagoEm && mesDe(d.pagoEm) === m).reduce((t, d) => t + d.valor, 0),
  }));
  const max = Math.max(1, ...linhas.flatMap((l) => [l.e, l.s]));
  return (
    <>
      <KpiGrid
        items={[
          { label: "Entradas", value: brl(totE), note: P.rotulo, positive: true },
          { label: "Despesas", value: brl(totS), note: porCat.slice(0, 2).map(([c]) => c).join(", ") || "Nenhuma" },
          { label: "Saldo", value: brl(totE - totS), note: totE ? `Sobra ${pct((totE - totS) / totE)} das entradas` : "Entradas menos despesas", positive: totE - totS > 0 },
          { label: "Contas a pagar", value: brl(aPagar.reduce((s, d) => s + d.valor, 0)), note: vencidas.length ? plural(vencidas.length, "vencida", "vencidas") : "Nada vencido", alert: vencidas.length > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Despesas por categoria" sub={`${P.rotulo} · ${brl(totS)}`} />
          <Barras itens={porCat} fmt={brl} vazio="Nenhuma despesa paga no período." />
        </Card>
        <Card>
          <CardHead title="Entradas e despesas" sub="Saldo de cada mês" />
          <div className="flex items-center gap-4 pb-3 text-[13px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-green" /> Entradas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-ink" /> Despesas
            </span>
          </div>
          {linhas.map((l) => (
            <div key={l.m} className="flex items-center gap-3 border-t border-line py-2.5">
              <span className="w-12 text-sm text-muted">{P.nomeMes(l.m)}</span>
              <div className="flex flex-1 flex-col gap-1">
                <div className="h-2 rounded bg-green" style={{ width: `${Math.max(1, (l.e / max) * 100)}%` }} />
                <div className="h-2 rounded bg-ink" style={{ width: `${Math.max(1, (l.s / max) * 100)}%` }} />
              </div>
              <span className={`w-[96px] text-right text-sm font-medium ${l.e - l.s >= 0 ? "text-green" : "text-red"}`}>{brl(l.e - l.s)}</span>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}

/* ---------- Estoque ---------- */

export function RelatorioEstoque(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const valorTotal = db.materiais.reduce((s, m) => s + m.qtd * m.custo, 0);
  const porCat = contar(
    db.materiais,
    (m) => m.categoria,
    (m) => m.qtd * m.custo,
  );
  const custo = (id: string) => db.materiais.find((m) => m.id === id)?.custo ?? 0;
  const uso = contar(
    db.movimentacoes.filter((x) => x.tipo === "Uso" && P.dentro(x.data)),
    (x) => x.materialId,
    (x) => -x.qtd,
  )
    .map(([id, q]) => ({ m: db.materiais.find((x) => x.id === id), q }))
    .filter((x) => x.m)
    .map(({ m, q }) => ({ m: m!, q, v: q * m!.custo }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 6);
  const perdas = db.movimentacoes.filter((x) => x.tipo === "Perda" && P.dentro(x.data)).reduce((s, x) => s + -x.qtd * custo(x.materialId), 0);
  const usado = db.movimentacoes.filter((x) => x.tipo === "Uso" && P.dentro(x.data)).reduce((s, x) => s + -x.qtd * custo(x.materialId), 0);
  const acabando = db.materiais.filter(materialAcabando);
  return (
    <>
      <KpiGrid
        items={[
          { label: "Valor em estoque", value: brl(valorTotal), note: `${db.materiais.length} materiais, pelo último custo` },
          { label: "Material usado", value: brl(usado), note: P.rotulo },
          { label: "Acabando", value: String(acabando.length), note: acabando.map((m) => m.nome).slice(0, 2).join(", ") || "Tudo acima do mínimo", alert: acabando.length > 0 },
          { label: "Perdas", value: brl(perdas), note: P.rotulo, alert: perdas > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHead title="Valor por categoria" sub="Estoque de hoje" />
          <Barras itens={porCat} fmt={brl} vazio="Nenhum material cadastrado." />
        </Card>
        <Card>
          <CardHead title="Materiais mais usados" sub={P.rotulo} />
          <Linhas itens={uso.map(({ m, q, v }) => ({ a: m.nome, b: `${numStr(q)} ${m.un}`, c: brl(v) }))} vazio="Nenhum uso registrado." />
        </Card>
      </div>
    </>
  );
}

/* ---------- Compras ---------- */

export function RelatorioCompras(props: PropsRelatorio) {
  const db = useDB();
  const P = periodo(props);
  const T = hoje();
  const periodoC = db.compras.filter((c) => P.dentro(c.data));
  const gastoMaterial = db.despesas.filter((d) => d.categoria === "Material" && P.dentro(d.vencimento)).reduce((s, d) => s + d.valor, 0);
  const porForn = contar(
    periodoC,
    (c) => db.fornecedores.find((f) => f.id === c.fornecedorId)?.nome ?? "—",
    valorCompra,
  );
  const pendentes = db.compras.filter((c) => situacaoCompra(c) !== "Recebida");
  const atrasadas = pendentes.filter((c) => c.previsao < T);
  const porMes = P.lista.map((m) => ({ label: P.nomeMes(m), valor: db.despesas.filter((d) => d.categoria === "Material" && mesDe(d.vencimento) === m).reduce((s, d) => s + d.valor, 0), parcial: m === P.atual }));
  return (
    <>
      <KpiGrid
        items={[
          { label: "Gasto com material", value: brl(gastoMaterial), note: P.rotulo },
          { label: "Compras registradas", value: String(periodoC.length), note: brl(periodoC.reduce((s, c) => s + valorCompra(c), 0)) },
          { label: "Aguardando entrega", value: String(pendentes.length), note: brl(pendentes.reduce((s, c) => s + valorCompra(c), 0)) },
          { label: "Entregas atrasadas", value: String(atrasadas.length), note: atrasadas.length ? "Cobrar o fornecedor" : "Nenhuma", alert: atrasadas.length > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Gasto com material por mês" sub={P.rotulo} />
          <Colunas dados={porMes} fmt={mil} />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHead title="Por fornecedor" sub="Compras registradas no período" />
          <Barras itens={porForn} fmt={brl} vazio="Nenhuma compra no período." />
        </Card>
      </div>
    </>
  );
}
