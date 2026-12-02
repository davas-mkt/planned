"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button, Card, CardHead, Colunas, HBar, KpiGrid, PageHeader, Select } from "@/components/ui";
import { useDB } from "@/lib/store";
import { addMeses, brl, diffDias, hoje, MESES_CURTOS, mesDe, numStr, pct } from "@/lib/format";
import { custoOrcamento, etapaTone, margem, pedidoAberto } from "@/lib/regras";

const PERIODOS = [
  { value: "3", label: "Últimos 3 meses" },
  { value: "6", label: "Últimos 6 meses" },
  { value: "12", label: "Últimos 12 meses" },
];

export default function Relatorios() {
  const db = useDB();
  const cfg = db.config;
  const T = hoje();
  const [n, setN] = useState("6");
  const meses = Array.from({ length: Number(n) }, (_, i) => mesDe(addMeses(`${mesDe(T)}-01`, i - Number(n) + 1)));
  const inicio = `${meses[0]}-01`;
  const inicioAnt = `${mesDe(addMeses(inicio, -Number(n)))}-01`;

  const recebido = (de: string, ate: string) => db.parcelas.filter((x) => x.recebidoEm && x.recebidoEm >= de && x.recebidoEm < ate).reduce((s, x) => s + x.valor, 0);
  const fat = recebido(inicio, "9999");
  const fatAnt = recebido(inicioAnt, inicio);
  const varFat = fatAnt > 0 ? (fat - fatAnt) / fatAnt : 0;

  const aprovados = db.orcamentos.filter((o) => o.situacao === "Aprovado" && o.respondidoEm && o.respondidoEm >= inicio);
  const margemMedia = aprovados.length ? aprovados.reduce((s, o) => s + margem(o.valor, custoOrcamento(o)), 0) / aprovados.length : 0;
  const entregues = db.pedidos.filter((p) => p.entregueEm && p.entregueEm >= inicio);
  const tempo = entregues.length ? Math.round(entregues.reduce((s, p) => s + diffDias(p.criadoEm, p.entregueEm!), 0) / entregues.length) : 0;
  const comAtraso = entregues.filter((p) => p.entregueEm! > p.entrega).length;
  const enviados = db.orcamentos.filter((o) => o.enviadoEm && o.enviadoEm >= inicio);
  const nA = enviados.filter((o) => o.situacao === "Aprovado").length;
  const nR = enviados.filter((o) => o.situacao === "Recusado").length;
  const nS = enviados.filter((o) => o.situacao === "Enviado").length;
  const motivos = new Map<string, number>();
  enviados.filter((o) => o.motivoRecusa).forEach((o) => motivos.set(o.motivoRecusa!, (motivos.get(o.motivoRecusa!) ?? 0) + 1));
  const motivo = [...motivos.entries()].sort((a, b) => b[1] - a[1])[0];

  const porMes = meses.map((m) => ({
    label: MESES_CURTOS[Number(m.slice(5)) - 1],
    valor: db.parcelas.filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === m).reduce((s, x) => s + x.valor, 0),
    parcial: m === mesDe(T),
  }));
  const melhor = porMes.filter((m) => !m.parcial).sort((a, b) => b.valor - a.valor)[0]?.label;

  const abertos = db.pedidos.filter((p) => pedidoAberto(p, cfg));
  const etapas = cfg.etapas.slice(0, -1).map((e) => [e, abertos.filter((p) => p.etapa === e).length] as const);
  const maxE = Math.max(1, ...etapas.map(([, q]) => q));

  const uso = new Map<string, number>();
  db.movimentacoes.filter((x) => x.tipo === "Uso" && x.data >= inicio).forEach((x) => uso.set(x.materialId, (uso.get(x.materialId) ?? 0) - x.qtd));
  const materiais = [...uso.entries()]
    .map(([id, q]) => ({ m: db.materiais.find((x) => x.id === id), q }))
    .filter((x) => x.m)
    .map((x) => ({ ...x, v: x.q * x.m!.custo }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5);

  const mil = (v: number) => (v >= 1000 ? `${numStr(Math.round(v / 100) / 10)} mil` : brl(v));

  return (
    <>
      <PageHeader
        back
        title="Relatórios"
        sub="Visão geral de todos os módulos"
        actions={
          <>
            <Select value={n} onChange={(e) => setN(e.target.value)} options={PERIODOS} aria-label="Período" className="md:w-[190px]" />
            <Button variant="secondary" icon={Download} className="hidden md:inline-flex" onClick={() => window.print()}>
              Exportar PDF
            </Button>
          </>
        }
      />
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
          <p className="pt-3 text-xs text-muted">{MESES_CURTOS[Number(mesDe(T).slice(5)) - 1]} em andamento{melhor ? ` · melhor mês: ${melhor}` : ""}</p>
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
          {etapas.map(([e, q]) => (
            <HBar key={e} label={e} value={q} max={maxE} text={String(q)} color={etapaTone(e, cfg) === "green" ? "var(--green)" : "var(--accent)"} />
          ))}
          <div className="flex border-t border-line pt-4 text-sm">
            <span className="flex-1 text-muted">Entregues com atraso no período</span>
            <span className={`font-medium ${comAtraso ? "text-red" : ""}`}>
              {comAtraso} de {entregues.length}
            </span>
          </div>
        </Card>

        <Card>
          <CardHead title="Materiais mais usados" sub="Saída do estoque no período" />
          {materiais.length === 0 && <p className="border-t border-line py-3 text-sm text-muted">Nenhum uso registrado.</p>}
          {materiais.map(({ m, q, v }) => (
            <div key={m!.id} className="flex items-center gap-3 border-t border-line py-3 text-[15px]">
              <span className="flex-1">{m!.nome}</span>
              <span className="text-sm text-muted">
                {numStr(q)} {m!.un}
              </span>
              <span className="hidden w-[90px] text-right font-medium md:block">{brl(v)}</span>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
