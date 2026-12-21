"use client";

import { useState } from "react";
import { useAbrir } from "@/lib/abrir";
import { MessageCircle } from "lucide-react";
import { Button, IconButton, MobileList, PageHeader, Table, Two } from "@/components/ui";
import { FornecedorModal } from "@/components/forms";
import { useDB } from "@/lib/store";
import { brl, fmtData, linkWhatsApp } from "@/lib/format";
import { valorCompra } from "@/lib/regras";
import type { Fornecedor } from "@/lib/types";

export default function Fornecedores() {
  const db = useDB();
  const [modal, setModal] = useState<{ f?: Fornecedor } | null>(null);
  useAbrir("/fornecedores", (id) => {
    const f = db.fornecedores.find((x) => x.id === id);
    if (f) setModal({ f });
  });
  const lista = [...db.fornecedores].sort((a, b) => a.nome.localeCompare(b.nome));
  const resumo = (id: string) => {
    const cs = db.compras.filter((c) => c.fornecedorId === id).sort((a, b) => b.data.localeCompare(a.data));
    return { n: cs.length, total: cs.reduce((s, c) => s + valorCompra(c), 0), ultima: cs[0]?.data };
  };
  return (
    <>
      <PageHeader back backHref="/compras" backLabel="Compras" title="Fornecedores" actions={<Button onClick={() => setModal({})}>Novo fornecedor</Button>} />
      <Table
        cols={[
          { label: "Fornecedor" },
          { label: "Telefone", width: "150px" },
          { label: "Compras", width: "80px", align: "right" },
          { label: "Total", width: "120px", align: "right" },
          { label: "Última", width: "90px" },
          { label: "", width: "50px", align: "right" },
        ]}
        onRow={(i) => setModal({ f: lista[i] })}
        empty="Nenhum fornecedor cadastrado."
        rows={lista.map((f) => {
          const r = resumo(f.id);
          return [
            <Two key="n" a={f.nome} b={[f.contato, f.obs].filter(Boolean).join(" · ") || "—"} />,
            f.telefone || "—",
            r.n,
            brl(r.total),
            fmtData(r.ultima),
            f.telefone ? <IconButton key="w" icon={MessageCircle} label={`WhatsApp de ${f.nome}`} tone="green" href={linkWhatsApp(f.telefone)} external /> : null,
          ];
        })}
      />
      <MobileList
        empty="Nenhum fornecedor cadastrado."
        rows={lista.map((f) => ({
          onClick: () => setModal({ f }),
          a: f.nome,
          b: [f.telefone, f.contato].filter(Boolean).join(" · ") || "—",
          right: <span className="text-sm text-muted">{resumo(f.id).n} compras</span>,
        }))}
      />
      {modal && <FornecedorModal fornecedor={modal.f} onClose={() => setModal(null)} />}
    </>
  );
}
