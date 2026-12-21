"use client";

import { useState } from "react";
import { useAbrir } from "@/lib/abrir";
import { ArrowDownUp, Pencil } from "lucide-react";
import { Button, Filters, IconButton, MobileList, Modal, PageHeader, Pill, SmallButton, Table, Two, ViewTabs, type Vista } from "@/components/ui";
import { CATEGORIAS_MATERIAL, MaterialModal, MovimentacaoModal } from "@/components/forms";
import { RelatorioEstoque } from "@/components/relatorios";
import { useDB } from "@/lib/store";
import { brl, fmtData, numStr } from "@/lib/format";
import { bate, materialAcabando, numeroFmt } from "@/lib/regras";
import type { Material, Movimentacao } from "@/lib/types";

function Nivel({ m, compact }: { m: Material; compact?: boolean }) {
  const baixo = materialAcabando(m);
  const pctv = Math.min(100, m.minimo > 0 ? (m.qtd / (m.minimo * 3)) * 100 : 100);
  return (
    <div className="flex flex-col gap-1.5">
      {!compact && (
        <span className={`font-medium ${baixo ? "text-red" : ""}`}>
          {numStr(m.qtd)} {m.un}
        </span>
      )}
      <div className="h-[5px] w-full max-w-[200px] rounded-full bg-track">
        <div className="h-[5px] rounded-full" style={{ width: `${Math.max(4, pctv)}%`, background: baixo ? "var(--red)" : "var(--subtle)" }} />
      </div>
    </div>
  );
}

const FILTROS = ["Todos", "Acabando", ...CATEGORIAS_MATERIAL] as const;
type Filtro = (typeof FILTROS)[number];

export default function Estoque() {
  const db = useDB();
  const [vista, setVista] = useState<Vista>("Lista");
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState<{ t: "novo" } | { t: "editar"; m: Material } | { t: "mov"; id?: string } | { t: "hist"; m: Material } | null>(null);
  useAbrir("/estoque", (id) => {
    const m = db.materiais.find((x) => x.id === id);
    if (m) setModal({ t: "hist", m });
  });

  const passa = (m: Material, f: Filtro) => (f === "Todos" ? true : f === "Acabando" ? materialAcabando(m) : m.categoria === f);
  const lista = db.materiais.filter((m) => passa(m, filtro) && bate(busca, m.nome, m.detalhe)).sort((a, b) => Number(materialAcabando(b)) - Number(materialAcabando(a)) || a.nome.localeCompare(b.nome));
  const ultimaMov = (id: string) => db.movimentacoes.filter((x) => x.materialId === id).sort((a, b) => b.data.localeCompare(a.data))[0];
  const descMov = (x?: Movimentacao) => {
    if (!x) return "—";
    const ped = x.pedidoId ? db.pedidos.find((p) => p.id === x.pedidoId) : undefined;
    const comp = x.compraId ? db.compras.find((c) => c.id === x.compraId) : undefined;
    const ond = ped ? ` · Pedido ${numeroFmt(ped.numero)}` : comp ? ` · Compra ${numeroFmt(comp.numero)}` : "";
    return `${x.tipo === "Ajuste" ? "Contagem" : x.tipo}${ond} · ${fmtData(x.data)}`;
  };

  return (
    <>
      <PageHeader
        back
        title="Estoque"
        sub="Materiais da oficina"
        actions={
          <>
            <Button variant="secondary" icon={ArrowDownUp} onClick={() => setModal({ t: "mov" })}>
              Registrar movimentação
            </Button>
            <Button onClick={() => setModal({ t: "novo" })}>Novo material</Button>
          </>
        }
      />
      <ViewTabs value={vista} onChange={setVista} />
      {vista === "Relatório" ? (
        <RelatorioEstoque />
      ) : (
        <>
          <Filters chips={FILTROS.map((f) => [f, f === "Todos" || f === "Acabando" ? db.materiais.filter((m) => passa(m, f)).length : null])} value={filtro} onChange={setFiltro} search="Buscar material" busca={busca} onBusca={setBusca} />
          <Table
            cols={[
              { label: "Material" },
              { label: "Categoria", width: "120px" },
              { label: "Disponível", width: "160px" },
              { label: "Mínimo", width: "90px", align: "right" },
              { label: "Última movimentação", width: "220px" },
              { label: "Situação", width: "96px" },
              { label: "", width: "120px", align: "right" },
            ]}
            onRow={(i) => setModal({ t: "hist", m: lista[i] })}
            empty="Nenhum material encontrado."
            rows={lista.map((m) => [
              <Two key="n" a={m.nome} b={m.detalhe || "—"} />,
              m.categoria,
              <Nivel key="q" m={m} />,
              `${numStr(m.minimo)} ${m.un}`,
              <span key="u" className="block truncate text-sm">
                {descMov(ultimaMov(m.id))}
              </span>,
              <Pill key="s" tone={materialAcabando(m) ? "red" : "green"}>
                {materialAcabando(m) ? "Acabando" : "OK"}
              </Pill>,
              <div key="a" className="flex gap-1.5">
                <SmallButton onClick={() => setModal({ t: "mov", id: m.id })}>Movimentar</SmallButton>
                <IconButton icon={Pencil} label={`Editar ${m.nome}`} onClick={() => setModal({ t: "editar", m })} />
              </div>,
            ])}
          />
          <MobileList
            empty="Nenhum material encontrado."
            rows={lista.map((m) => ({
              onClick: () => setModal({ t: "hist", m }),
              a: m.nome,
              b: `${numStr(m.qtd)} de mín. ${numStr(m.minimo)} ${m.un}`,
              extra: (
                <div className="pt-2">
                  <Nivel m={m} compact />
                </div>
              ),
              right: <Pill tone={materialAcabando(m) ? "red" : "green"}>{materialAcabando(m) ? "Acabando" : "OK"}</Pill>,
            }))}
          />
        </>
      )}
      {modal?.t === "novo" && <MaterialModal onClose={() => setModal(null)} />}
      {modal?.t === "editar" && <MaterialModal material={modal.m} onClose={() => setModal(null)} />}
      {modal?.t === "mov" && <MovimentacaoModal materialId={modal.id} onClose={() => setModal(null)} />}
      {modal?.t === "hist" && (
        <Historico
          id={modal.m.id}
          descMov={descMov}
          onClose={() => setModal(null)}
          onMov={() => setModal({ t: "mov", id: modal.m.id })}
          onEditar={() => setModal({ t: "editar", m: modal.m })}
        />
      )}
    </>
  );
}

function Historico({ id, descMov, onClose, onMov, onEditar }: { id: string; descMov: (x?: Movimentacao) => string; onClose: () => void; onMov: () => void; onEditar: () => void }) {
  const db = useDB();
  const m = db.materiais.find((x) => x.id === id);
  if (!m) return null;
  const movs = db.movimentacoes.filter((x) => x.materialId === id).sort((a, b) => b.data.localeCompare(a.data));
  return (
    <Modal
      open
      onClose={onClose}
      title={m.nome}
      sub={`${numStr(m.qtd)} ${m.un} · mínimo ${numStr(m.minimo)} · ${brl(m.custo)} por unidade`}
      footer={
        <>
          <Button variant="secondary" icon={Pencil} onClick={onEditar}>
            Editar
          </Button>
          <Button icon={ArrowDownUp} onClick={onMov}>
            Movimentar
          </Button>
        </>
      }
    >
      <div className="text-[13px] font-medium text-muted">Histórico</div>
      {movs.length === 0 && <p className="text-sm text-muted">Nenhuma movimentação.</p>}
      <div>
        {movs.slice(0, 40).map((x) => (
          <div key={x.id} className="flex items-center gap-3 border-t border-line py-2.5 text-[15px]">
            <span className="min-w-0 flex-1 truncate">
              {descMov(x)}
              {x.obs ? <span className="text-muted"> · {x.obs}</span> : null}
            </span>
            <span className={`font-medium ${x.qtd > 0 ? "text-green" : ""}`}>
              {x.qtd > 0 ? "+" : "−"}
              {numStr(Math.abs(x.qtd))}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}
