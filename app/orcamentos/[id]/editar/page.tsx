"use client";

import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { OrcamentoForm } from "@/components/OrcamentoForm";
import { NaoEncontrado } from "@/components/NaoEncontrado";
import { useDB } from "@/lib/store";
import { numeroFmt } from "@/lib/regras";

export default function EditarOrcamento() {
  const { id } = useParams<{ id: string }>();
  const o = useDB().orcamentos.find((x) => x.id === id);
  if (!o) return <NaoEncontrado oque="Orçamento" voltar="/orcamentos" />;
  return (
    <>
      <PageHeader back backHref={`/orcamentos/${o.id}`} backLabel={`Orçamento ${numeroFmt(o.numero)}`} title="Editar orçamento" />
      <OrcamentoForm orcamento={o} />
    </>
  );
}
