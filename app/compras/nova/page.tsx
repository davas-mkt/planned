"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button, Card, CardHead, Field, IconButton, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { FornecedorModal, useFormas } from "@/components/forms";
import { useAcoes, useDB } from "@/lib/store";
import { addDias, brl, hoje, numStr, parseNum, uid } from "@/lib/format";
import { materialAcabando } from "@/lib/regras";

type Linha = { id: string; materialId: string; qtd: string; custo: string };

export default function NovaCompra() {
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const formas = useFormas();
  const [fornecedorId, setFornecedorId] = useState(db.fornecedores[0]?.id ?? "");
  const [novoForn, setNovoForn] = useState(false);
  const [linhas, setLinhas] = useState<Linha[]>([{ id: uid(), materialId: "", qtd: "1", custo: "" }]);
  const [previsao, setPrevisao] = useState(addDias(hoje(), 3));
  const [forma, setForma] = useState(formas[0]);
  const [vencimento, setVencimento] = useState(hoje());
  const [pago, setPago] = useState(false);
  const [obs, setObs] = useState("");

  const set = (id: string, patch: Partial<Linha>) => setLinhas((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const escolher = (id: string, mid: string) => {
    const m = db.materiais.find((x) => x.id === mid);
    set(id, { materialId: mid, custo: m ? numStr(m.custo) : "" });
  };
  const sugerir = () => {
    const ja = new Set(linhas.map((l) => l.materialId));
    const novos = db.materiais
      .filter((m) => materialAcabando(m) && !ja.has(m.id))
      .map((m) => ({ id: uid(), materialId: m.id, qtd: numStr(Math.max(1, Math.ceil(m.minimo * 2 - m.qtd))), custo: numStr(m.custo) }));
    setLinhas((xs) => [...xs.filter((x) => x.materialId), ...novos]);
  };
  const validas = linhas.filter((l) => l.materialId && parseNum(l.qtd) > 0);
  const total = validas.reduce((s, l) => s + parseNum(l.qtd) * parseNum(l.custo), 0);
  const acabando = db.materiais.filter(materialAcabando).length;
  const opts = [{ value: "", label: "Escolha o material" }, ...db.materiais.map((m) => ({ value: m.id, label: `${m.nome} (${numStr(m.qtd)} ${m.un})` }))];

  return (
    <>
      <PageHeader back backHref="/compras" backLabel="Compras" title="Nova compra" />
      <form
        className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!fornecedorId || validas.length === 0) return;
          acoes.criarCompra(
            {
              fornecedorId,
              itens: validas.map((l) => ({ id: uid(), materialId: l.materialId, qtd: parseNum(l.qtd), custoUnit: parseNum(l.custo), recebido: 0 })),
              data: hoje(),
              previsao,
              forma,
              obs,
            },
            vencimento,
            pago,
          );
          router.push("/compras");
        }}
      >
        <Card className="flex flex-col gap-3">
          <CardHead
            title="Materiais"
            action={
              acabando > 0 ? (
                <button type="button" onClick={sugerir} className="text-[13px] font-medium text-accent md:text-sm">
                  Adicionar os {acabando} que estão acabando
                </button>
              ) : undefined
            }
          />
          <div className="hidden grid-cols-[minmax(0,1fr)_90px_110px_100px_36px] gap-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase md:grid">
            <span>Material</span>
            <span>Qtd.</span>
            <span>Custo un.</span>
            <span className="text-right">Subtotal</span>
            <span />
          </div>
          {linhas.map((l) => (
            <div key={l.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 border-t border-line pt-3 md:grid-cols-[minmax(0,1fr)_90px_110px_100px_36px] md:items-center md:border-0 md:pt-0">
              <Select aria-label="Material" value={l.materialId} onChange={(e) => escolher(l.id, e.target.value)} options={opts} className="col-span-3 md:col-span-1" />
              <Input aria-label="Quantidade" value={l.qtd} onChange={(e) => set(l.id, { qtd: e.target.value })} inputMode="decimal" />
              <Input aria-label="Custo por unidade" value={l.custo} onChange={(e) => set(l.id, { custo: e.target.value })} inputMode="decimal" placeholder="0,00" />
              <span className="hidden text-right text-[15px] font-medium md:block">{brl(parseNum(l.qtd) * parseNum(l.custo))}</span>
              <IconButton icon={Trash2} label="Remover" onClick={() => setLinhas((xs) => xs.filter((x) => x.id !== l.id))} />
            </div>
          ))}
          <div>
            <Button variant="secondary" small onClick={() => setLinhas((xs) => [...xs, { id: uid(), materialId: "", qtd: "1", custo: "" }])}>
              Adicionar material
            </Button>
          </div>
          <p className="text-xs text-subtle">Material novo? Cadastre primeiro em Estoque.</p>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <CardHead title="Fornecedor e pagamento" />
          <Field label="Fornecedor">
            <div className="flex gap-2">
              <Select value={fornecedorId} onChange={(e) => setFornecedorId(e.target.value)} options={[{ value: "", label: "Escolha" }, ...db.fornecedores.map((f) => ({ value: f.id, label: f.nome }))]} />
              <Button variant="secondary" small className="shrink-0" onClick={() => setNovoForn(true)}>
                Novo
              </Button>
            </div>
          </Field>
          <Field label="Previsão de chegada">
            <Input type="date" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3.5">
            <Field label="Forma">
              <Select value={forma} onChange={(e) => setForma(e.target.value)} options={formas} />
            </Field>
            <Field label="Vencimento">
              <Input type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pago} onChange={(e) => setPago(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            Já paguei
          </label>
          <Field label="Observações">
            <Textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={2} />
          </Field>
          <div className="flex items-center border-t border-line pt-3.5 text-[15px] font-medium">
            <span className="flex-1">Total</span>
            <span className="text-lg">{brl(total)}</span>
          </div>
          <Button icon={null} type="submit" full disabled={!fornecedorId || validas.length === 0}>
            Registrar compra
          </Button>
          <p className="text-xs text-subtle">A compra entra como conta a pagar no Financeiro.</p>
        </Card>
      </form>
      {novoForn && <FornecedorModal onClose={() => setNovoForn(false)} onSalvo={setFornecedorId} />}
    </>
  );
}
