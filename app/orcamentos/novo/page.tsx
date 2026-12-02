"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { OrcamentoForm } from "@/components/OrcamentoForm";

function Conteudo() {
  const cliente = useSearchParams().get("cliente") ?? undefined;
  return <OrcamentoForm clienteInicial={cliente} />;
}

export default function NovoOrcamento() {
  return (
    <>
      <PageHeader back backHref="/orcamentos" backLabel="Orçamentos" title="Novo orçamento" />
      <Suspense>
        <Conteudo />
      </Suspense>
    </>
  );
}
