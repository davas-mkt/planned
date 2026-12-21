"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardHead, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { ClienteSelect, PlanoFields } from "@/components/forms";
import { useAcoes, useDB, useVePagamentos } from "@/lib/store";
import { SemPermissao } from "@/components/SemPermissao";
import { addDias, hoje, parseNum } from "@/lib/format";
import type { PlanoPagamento } from "@/lib/regras";

function Form() {
  const db = useDB();
  const acoes = useAcoes();
  const router = useRouter();
  const cfg = db.config;
  const formas = cfg.formas.filter((f) => f.ativo).map((f) => f.nome);
  const [clienteId, setClienteId] = useState(useSearchParams().get("cliente") ?? "");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [custo, setCusto] = useState("");
  const [entrega, setEntrega] = useState(addDias(hoje(), cfg.prazoDias));
  const [obs, setObs] = useState("");
  const [plano, setPlano] = useState<PlanoPagamento>({ sinalPct: cfg.sinalPadrao, formaSinal: formas[0], restante: "entrega", nParcelas: 2, formaRestante: formas[0] });
  const [sinalRecebido, setSinalRecebido] = useState(true);
  const v = parseNum(valor);
  const valido = clienteId && titulo.trim() && v > 0 && entrega;

  return (
    <form
      className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        const id = acoes.criarPedido({ clienteId, titulo: titulo.trim(), descricao, valor: v, custoPrevisto: parseNum(custo), entrega, obs }, plano, sinalRecebido);
        router.push(`/pedidos/${id}`);
      }}
    >
      <Card className="flex flex-col gap-3.5">
        <CardHead title="Pedido" sub="Para quando não houve orçamento no sistema. Se houve, aprove o orçamento." />
        <Field label="Cliente">
          <ClienteSelect value={clienteId} onChange={setClienteId} />
        </Field>
        <Field label="Móvel">
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Guarda-roupa casal, 6 portas" required />
        </Field>
        <Field label="Descrição">
          <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} />
        </Field>
        <div className="grid gap-3.5 md:grid-cols-3">
          <Field label="Valor (R$)">
            <Input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" required />
          </Field>
          <Field label="Custo previsto (R$)">
            <Input value={custo} onChange={(e) => setCusto(e.target.value)} inputMode="decimal" placeholder="Opcional" />
          </Field>
          <Field label="Entrega prevista">
            <Input type="date" value={entrega} onChange={(e) => setEntrega(e.target.value)} required />
          </Field>
        </div>
        <Field label="Observações">
          <Textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={2} />
        </Field>
      </Card>
      <div className="flex flex-col gap-4">
        <PlanoFields plano={plano} onChange={setPlano} valor={v} sinalRecebido={sinalRecebido} onSinalRecebido={setSinalRecebido} />
        <Button icon={null} type="submit" disabled={!valido} full>
          Criar pedido
        </Button>
        <Button icon={null} variant="secondary" full onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export default function NovoPedido() {
  const vePagamentos = useVePagamentos();
  return (
    <>
      <PageHeader back backHref="/pedidos" backLabel="Pedidos" title="Novo pedido" />
      {vePagamentos ? (
        <Suspense>
          <Form />
        </Suspense>
      ) : (
        <SemPermissao voltar="/pedidos" />
      )}
    </>
  );
}
