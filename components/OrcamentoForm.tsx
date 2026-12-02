"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button, Card, CardHead, Field, IconButton, Input, Select, Textarea } from "./ui";
import { ClienteSelect } from "./forms";
import { useAcoes, useDB } from "@/lib/store";
import { brl, hoje, numStr, parseNum, pct, uid } from "@/lib/format";
import { margem, precoSugerido } from "@/lib/regras";
import type { Orcamento } from "@/lib/types";

type ItemForm = { id: string; materialId: string; descricao: string; qtd: string; un: string; custoUnit: string };

export function OrcamentoForm({ orcamento, clienteInicial }: { orcamento?: Orcamento; clienteInicial?: string }) {
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const cfg = db.config;

  const [clienteId, setClienteId] = useState(orcamento?.clienteId ?? clienteInicial ?? "");
  const [titulo, setTitulo] = useState(orcamento?.titulo ?? "");
  const [descricao, setDescricao] = useState(orcamento?.descricao ?? "");
  const [itens, setItens] = useState<ItemForm[]>(() =>
    orcamento
      ? orcamento.itens.map((i) => ({ id: i.id, materialId: i.materialId ?? "", descricao: i.descricao, qtd: numStr(i.qtd), un: i.un, custoUnit: numStr(i.custoUnit) }))
      : [{ id: uid(), materialId: "", descricao: "", qtd: "1", un: "un.", custoUnit: "" }],
  );
  const [outros, setOutros] = useState(orcamento ? numStr(orcamento.outrosCustos) : "");
  const [margemAlvo, setMargemAlvo] = useState(String(cfg.margemPadrao));
  const [valor, setValor] = useState(orcamento ? numStr(orcamento.valor) : "");
  const [prazo, setPrazo] = useState(String(orcamento?.prazoDias ?? cfg.prazoDias));
  const [validade, setValidade] = useState(String(orcamento?.validadeDias ?? cfg.validadeDias));
  const [condicoes, setCondicoes] = useState(orcamento?.condicoes ?? cfg.condicoes);

  const custoItens = itens.reduce((s, i) => s + parseNum(i.qtd) * parseNum(i.custoUnit), 0);
  const custo = custoItens + parseNum(outros);
  const v = parseNum(valor);
  const sugerido = precoSugerido(custo, parseNum(margemAlvo) / 100);
  const m = margem(v, custo);

  const setItem = (id: string, patch: Partial<ItemForm>) => setItens((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const escolherMaterial = (id: string, mid: string) => {
    const mat = db.materiais.find((x) => x.id === mid);
    setItem(id, mat ? { materialId: mid, descricao: mat.nome, un: mat.un, custoUnit: numStr(mat.custo) } : { materialId: "" });
  };

  const valido = clienteId && titulo.trim() && v > 0;

  function salvar(enviar: boolean) {
    if (!valido) return;
    const enviado = orcamento?.enviadoEm ?? (enviar ? hoje() : undefined);
    const id = acoes.salvarOrcamento({
      id: orcamento?.id,
      numero: orcamento?.numero,
      clienteId,
      titulo: titulo.trim(),
      descricao,
      itens: itens
        .filter((i) => i.descricao.trim() || i.materialId)
        .map((i) => ({ id: i.id, descricao: i.descricao.trim(), qtd: parseNum(i.qtd), un: i.un, custoUnit: parseNum(i.custoUnit), materialId: i.materialId || undefined })),
      outrosCustos: parseNum(outros),
      valor: v,
      prazoDias: Math.max(1, parseNum(prazo)),
      validadeDias: Math.max(1, parseNum(validade)),
      condicoes,
      situacao: orcamento && orcamento.situacao !== "Rascunho" ? orcamento.situacao : enviar ? "Enviado" : "Rascunho",
      criadoEm: orcamento?.criadoEm ?? hoje(),
      enviadoEm: enviado,
      respondidoEm: orcamento?.respondidoEm,
      motivoRecusa: orcamento?.motivoRecusa,
      pedidoId: orcamento?.pedidoId,
    });
    router.push(enviar && !orcamento?.enviadoEm ? `/orcamentos/${id}/pdf` : `/orcamentos/${id}`);
  }

  const opcoesMaterial = [{ value: "", label: "Item avulso" }, ...db.materiais.map((x) => ({ value: x.id, label: x.nome }))];

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        salvar(false);
      }}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Cliente e móvel" />
            <Field label="Cliente">
              <ClienteSelect value={clienteId} onChange={setClienteId} />
            </Field>
            <Field label="Móvel">
              <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Cozinha planejada em MDF branco" required />
            </Field>
            <Field label="Descrição para o cliente" hint="Aparece no PDF: medidas, acabamento, o que está incluso.">
              <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={4} />
            </Field>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardHead title="Materiais e custos" sub="Só para você. O cliente não vê esta parte." />
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_70px_70px_100px_90px_36px] gap-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase md:grid">
              <span>Do estoque</span>
              <span>Descrição</span>
              <span>Qtd.</span>
              <span>Un.</span>
              <span>Custo un.</span>
              <span className="text-right">Subtotal</span>
              <span />
            </div>
            {itens.map((i) => (
              <div key={i.id} className="grid grid-cols-2 gap-2 border-t border-line pt-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_70px_70px_100px_90px_36px] md:items-center md:border-0 md:pt-0">
                <Select aria-label="Material do estoque" value={i.materialId} onChange={(e) => escolherMaterial(i.id, e.target.value)} options={opcoesMaterial} className="col-span-2 md:col-span-1" />
                <Input aria-label="Descrição" value={i.descricao} onChange={(e) => setItem(i.id, { descricao: e.target.value })} placeholder="Descrição" className="col-span-2 md:col-span-1" />
                <Input aria-label="Quantidade" value={i.qtd} onChange={(e) => setItem(i.id, { qtd: e.target.value })} inputMode="decimal" />
                <Input aria-label="Unidade" value={i.un} onChange={(e) => setItem(i.id, { un: e.target.value })} />
                <Input aria-label="Custo por unidade" value={i.custoUnit} onChange={(e) => setItem(i.id, { custoUnit: e.target.value })} inputMode="decimal" placeholder="0,00" />
                <span className="self-center text-right text-[15px] font-medium">{brl(parseNum(i.qtd) * parseNum(i.custoUnit))}</span>
                <div className="col-span-2 flex justify-end md:col-span-1">
                  <IconButton icon={Trash2} label="Remover item" onClick={() => setItens((xs) => xs.filter((x) => x.id !== i.id))} />
                </div>
              </div>
            ))}
            <div>
              <Button variant="secondary" small onClick={() => setItens((xs) => [...xs, { id: uid(), materialId: "", descricao: "", qtd: "1", un: "un.", custoUnit: "" }])}>
                Adicionar item
              </Button>
            </div>
            <div className="grid gap-3.5 border-t border-line pt-3.5 md:grid-cols-2">
              <Field label="Outros custos (R$)" hint="Mão de obra de terceiros, frete, instalação">
                <Input value={outros} onChange={(e) => setOutros(e.target.value)} inputMode="decimal" placeholder="0,00" />
              </Field>
              <div className="flex flex-col justify-end gap-1 text-[15px]">
                <div className="flex">
                  <span className="flex-1 text-muted">Materiais</span>
                  <span>{brl(custoItens)}</span>
                </div>
                <div className="flex font-medium">
                  <span className="flex-1">Custo total</span>
                  <span>{brl(custo)}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5 lg:sticky lg:top-6">
            <CardHead title="Preço" />
            <div className="grid grid-cols-2 gap-3.5">
              <Field label="Margem desejada (%)">
                <Input value={margemAlvo} onChange={(e) => setMargemAlvo(e.target.value)} inputMode="decimal" />
              </Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted">Preço sugerido</span>
                <button
                  type="button"
                  disabled={!sugerido}
                  onClick={() => setValor(numStr(sugerido))}
                  className="rounded-lg border border-dashed border-line px-3 py-2.5 text-left text-[15px] font-medium hover:border-ink disabled:opacity-50 md:rounded-md"
                  title="Usar este preço"
                >
                  {sugerido ? (
                    <span className="flex items-center">
                      <span className="flex-1">{brl(sugerido)}</span>
                      <span className="text-[13px] text-accent">Usar</span>
                    </span>
                  ) : (
                    "—"
                  )}
                </button>
              </div>
            </div>
            <Field label="Valor para o cliente (R$)">
              <Input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" className="text-lg font-medium" placeholder={sugerido ? numStr(sugerido) : "0,00"} required />
            </Field>
            <div className="flex items-center rounded-lg bg-surface-muted px-3 py-2.5 text-[15px]">
              <span className="flex-1 text-muted">Margem</span>
              <span className={`font-medium ${v > 0 && m < 0.2 ? "text-red" : v > 0 ? "text-green" : ""}`}>{v > 0 ? `${pct(m)} · ${brl(v - custo)}` : "—"}</span>
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              <Field label="Prazo de entrega (dias)">
                <Input value={prazo} onChange={(e) => setPrazo(e.target.value)} inputMode="numeric" />
              </Field>
              <Field label="Validade (dias)">
                <Input value={validade} onChange={(e) => setValidade(e.target.value)} inputMode="numeric" />
              </Field>
            </div>
            <Field label="Condições de pagamento">
              <Textarea value={condicoes} onChange={(e) => setCondicoes(e.target.value)} rows={2} />
            </Field>
            <div className="flex flex-col gap-2.5 border-t border-line pt-3.5">
              {(!orcamento || orcamento.situacao === "Rascunho") && (
                <Button icon={null} full disabled={!valido} onClick={() => salvar(true)}>
                  Salvar e enviar
                </Button>
              )}
              <Button icon={null} variant={!orcamento || orcamento.situacao === "Rascunho" ? "secondary" : "primary"} full type="submit" disabled={!valido}>
                {orcamento && orcamento.situacao !== "Rascunho" ? "Salvar alterações" : "Salvar rascunho"}
              </Button>
              <Button icon={null} variant="secondary" full onClick={() => router.back()}>
                Cancelar
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
