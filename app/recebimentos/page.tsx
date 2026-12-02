"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button, Card, CardHead, Colunas, Field, Filters, HBar, IconButton, KpiGrid, MobileList, Modal, PageHeader, Pill, Select, SmallButton, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { PagamentoModal } from "@/components/forms";
import { useDB } from "@/lib/store";
import { addMeses, brl, fmtData, hoje, linkWhatsApp, MESES_CURTOS, mesDe, plural } from "@/lib/format";
import { bate, dataPrevistaParcela, numeroFmt, parcelaTone, situacaoParcela } from "@/lib/regras";
import { textoWhatsAppCobranca } from "@/lib/textos";
import type { Parcela } from "@/lib/types";

const FILTROS = ["Pendentes", "Vencidos", "Recebidos", "Todos"] as const;
type Filtro = (typeof FILTROS)[number];

export default function Recebimentos() {
  const db = useDB();
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState<Filtro>("Pendentes");
  const [busca, setBusca] = useState("");
  const [pagar, setPagar] = useState<Parcela | null>(null);
  const [escolher, setEscolher] = useState(false);
  const T = hoje();
  const mes = mesDe(T);
  const fimMes = `${mes}-31`;

  const pedido = (id: string) => db.pedidos.find((p) => p.id === id);
  const cliente = (x: Parcela) => db.clientes.find((c) => c.id === pedido(x.pedidoId)?.clienteId);
  const com = db.parcelas.map((x) => ({ x, s: situacaoParcela(x, db, T) }));
  const passa = (s: string, f: Filtro) => (f === "Todos" ? true : f === "Pendentes" ? s !== "Recebido" : f === "Vencidos" ? s === "Vencido" : s === "Recebido");
  const lista = com
    .filter(({ x, s }) => passa(s, filtro) && bate(busca, cliente(x)?.nome, pedido(x.pedidoId)?.titulo, x.descricao))
    .sort((a, b) => (filtro === "Recebidos" ? (b.x.recebidoEm ?? "").localeCompare(a.x.recebidoEm ?? "") : dataPrevistaParcela(a.x, db).localeCompare(dataPrevistaParcela(b.x, db))))
    .slice(0, filtro === "Recebidos" || filtro === "Todos" ? 60 : undefined);

  const recebidoMes = db.parcelas.filter((x) => x.recebidoEm && mesDe(x.recebidoEm) === mes);
  const pend = com.filter(({ s }) => s !== "Recebido").map(({ x }) => x);
  const venc = com.filter(({ s }) => s === "Vencido").map(({ x }) => x);
  const previsto = pend.filter((x) => dataPrevistaParcela(x, db) <= fimMes);
  const soma = (xs: Parcela[]) => xs.reduce((s, x) => s + x.valor, 0);

  return (
    <>
      <PageHeader back title="Recebimentos" sub="Sinais, parcelas e pagamentos finais" actions={<Button onClick={() => setEscolher(true)}>Registrar pagamento</Button>} />
      <ViewTabs value={vista} onChange={setVista} />
      <KpiGrid
        items={[
          { label: "Recebido neste mês", value: brl(soma(recebidoMes)), note: plural(recebidoMes.length, "pagamento", "pagamentos"), positive: true },
          { label: "A receber", value: brl(soma(pend)), note: plural(pend.length, "parcela", "parcelas") },
          { label: "Vencido", value: brl(soma(venc)), note: plural(venc.length, "parcela", "parcelas"), alert: venc.length > 0 },
          { label: "Previsto até o fim do mês", value: brl(soma(previsto)), note: "Por vencimento ou entrega" },
        ]}
      />
      {vista === "Relatório" ? (
        <RelatorioRecebimentos />
      ) : (
        <>
          <Filters
            chips={FILTROS.map((f) => [f, f === "Recebidos" || f === "Todos" ? null : com.filter(({ s }) => passa(s, f)).length])}
            value={filtro}
            onChange={setFiltro}
            search="Buscar cliente"
            busca={busca}
            onBusca={setBusca}
          />
          <Table
            cols={[
              { label: "Cliente e pedido" },
              { label: "Parcela", width: "150px" },
              { label: "Forma", width: "110px" },
              { label: "Vencimento", width: "110px" },
              { label: "Valor", width: "110px", align: "right" },
              { label: "Situação", width: "100px" },
              { label: "", width: "130px", align: "right" },
            ]}
            hrefs={lista.map(({ x }) => `/pedidos/${x.pedidoId}`)}
            empty="Nada por aqui."
            rows={lista.map(({ x, s }) => {
              const p = pedido(x.pedidoId);
              const c = cliente(x);
              return [
                <Two key="c" a={c?.nome ?? "—"} b={p ? `Pedido ${numeroFmt(p.numero)} · ${p.titulo}` : "—"} />,
                <span key="d" className="block truncate">
                  {x.descricao}
                </span>,
                x.forma,
                <span key="v" className={s === "Vencido" ? "font-medium text-red" : ""}>
                  {x.recebidoEm ? fmtData(x.recebidoEm) : x.vencimento ? fmtData(x.vencimento) : "Na entrega"}
                </span>,
                brl(x.valor),
                <Pill key="s" tone={parcelaTone[s]}>
                  {s}
                </Pill>,
                s !== "Recebido" ? (
                  <div key="b" className="flex gap-1.5">
                    {s === "Vencido" && c && p && <IconButton icon={MessageCircle} label="Cobrar pelo WhatsApp" tone="green" href={linkWhatsApp(c.telefone, textoWhatsAppCobranca(x, p, c, db.config))} external />}
                    <SmallButton onClick={() => setPagar(x)}>Registrar</SmallButton>
                  </div>
                ) : null,
              ];
            })}
          />
          <MobileList
            empty="Nada por aqui."
            rows={lista.map(({ x, s }) => ({
              onClick: s !== "Recebido" ? () => setPagar(x) : undefined,
              href: s === "Recebido" ? `/pedidos/${x.pedidoId}` : undefined,
              a: cliente(x)?.nome ?? "—",
              b: `${x.descricao} · ${x.forma}`,
              right: (
                <>
                  <span className="text-[15px] font-medium">{brl(x.valor)}</span>
                  <span className={`text-xs ${s === "Vencido" ? "font-medium text-red" : "text-muted"}`}>
                    {s === "Recebido" ? `Recebido ${fmtData(x.recebidoEm)}` : x.vencimento ? `${s === "Vencido" ? "Venceu" : "Vence"} ${fmtData(x.vencimento)}` : "Na entrega"}
                  </span>
                </>
              ),
            }))}
          />
        </>
      )}
      {pagar && <PagamentoModal parcela={pagar} onClose={() => setPagar(null)} />}
      {escolher && (
        <EscolherParcela
          onClose={() => setEscolher(false)}
          onEscolher={(x) => {
            setEscolher(false);
            setPagar(x);
          }}
        />
      )}
    </>
  );
}

function EscolherParcela({ onClose, onEscolher }: { onClose: () => void; onEscolher: (x: Parcela) => void }) {
  const db = useDB();
  const pend = db.parcelas.filter((x) => !x.recebidoEm).sort((a, b) => dataPrevistaParcela(a, db).localeCompare(dataPrevistaParcela(b, db)));
  const [id, setId] = useState(pend[0]?.id ?? "");
  const label = (x: Parcela) => {
    const p = db.pedidos.find((y) => y.id === x.pedidoId);
    const c = db.clientes.find((y) => y.id === p?.clienteId);
    return `${c?.nome ?? "—"} · ${x.descricao} · ${brl(x.valor)}`;
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Registrar pagamento"
      sub="De qual parcela?"
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={null} disabled={!id} onClick={() => onEscolher(pend.find((x) => x.id === id)!)}>
            Continuar
          </Button>
        </>
      }
    >
      {pend.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma parcela pendente.</p>
      ) : (
        <Field label="Parcela">
          <Select value={id} onChange={(e) => setId(e.target.value)} options={pend.map((x) => ({ value: x.id, label: label(x) }))} />
        </Field>
      )}
    </Modal>
  );
}

function RelatorioRecebimentos() {
  const db = useDB();
  const T = hoje();
  const meses = Array.from({ length: 6 }, (_, i) => mesDe(addMeses(`${mesDe(T)}-01`, i - 5)));
  const recebidas = db.parcelas.filter((x) => x.recebidoEm && x.recebidoEm >= `${meses[0]}-01`);
  const porMes = meses.map((m) => ({
    label: MESES_CURTOS[Number(m.slice(5)) - 1],
    valor: recebidas.filter((x) => mesDe(x.recebidoEm!) === m).reduce((s, x) => s + x.valor, 0),
    parcial: m === mesDe(T),
  }));
  const formas = new Map<string, number>();
  recebidas.forEach((x) => formas.set(x.forma, (formas.get(x.forma) ?? 0) + x.valor));
  const ord = [...formas.entries()].sort((a, b) => b[1] - a[1]);
  const total = recebidas.reduce((s, x) => s + x.valor, 0);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <Card>
        <CardHead title="Recebido por mês" sub="Últimos 6 meses" />
        <Colunas dados={porMes} fmt={(v) => (v >= 1000 ? `${String(Math.round(v / 100) / 10).replace(".", ",")} mil` : brl(v))} />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHead title="Por forma de pagamento" sub={`${brl(total)} no período`} />
        {ord.map(([f, v]) => (
          <HBar key={f} label={f} value={v} max={total} text={brl(v)} color="var(--ink)" />
        ))}
      </Card>
    </div>
  );
}
