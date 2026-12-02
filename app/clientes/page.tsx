"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, MessageCircle } from "lucide-react";
import { Button, Filters, IconButton, MobileList, PageHeader, Table, Two } from "@/components/ui";
import { ClienteModal } from "@/components/forms";
import { useDB } from "@/lib/store";
import { brl, linkWhatsApp, MESES_CURTOS, plural } from "@/lib/format";
import { bate, pedidoAberto, situacaoParcela } from "@/lib/regras";

const FILTROS = ["Todos", "Com pedido em andamento", "Com pagamento pendente"] as const;
type Filtro = (typeof FILTROS)[number];

export default function Clientes() {
  const db = useDB();
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);

  const resumo = db.clientes.map((c) => {
    const peds = db.pedidos.filter((p) => p.clienteId === c.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    const ids = new Set(peds.map((p) => p.id));
    const pendente = db.parcelas.some((x) => ids.has(x.pedidoId) && situacaoParcela(x, db) !== "Recebido");
    const ultimo = peds[0];
    return {
      c,
      n: peds.length,
      aberto: peds.some((p) => pedidoAberto(p, db.config)),
      pendente,
      total: peds.reduce((s, p) => s + p.valor, 0),
      ultimo: ultimo ? `${ultimo.titulo} · ${MESES_CURTOS[Number(ultimo.criadoEm.slice(5, 7)) - 1].toLowerCase()}` : "—",
      orcAberto: db.orcamentos.some((o) => o.clienteId === c.id && o.situacao === "Enviado"),
    };
  });
  const passa = (r: (typeof resumo)[number], f: Filtro) => (f === "Todos" ? true : f === "Com pedido em andamento" ? r.aberto : r.pendente);
  const lista = resumo.filter((r) => passa(r, filtro) && bate(busca, r.c.nome, r.c.telefone, r.c.bairro)).sort((a, b) => a.c.nome.localeCompare(b.c.nome));

  return (
    <>
      <PageHeader title="Clientes" sub={`${plural(db.clientes.length, "cliente cadastrado", "clientes cadastrados")}`} actions={<Button onClick={() => setNovo(true)}>Novo cliente</Button>} />
      <Filters chips={FILTROS.map((f) => [f, resumo.filter((r) => passa(r, f)).length])} value={filtro} onChange={setFiltro} search="Buscar nome ou telefone" busca={busca} onBusca={setBusca} />
      <Table
        cols={[
          { label: "Cliente" },
          { label: "Telefone", width: "150px" },
          { label: "Bairro", width: "130px" },
          { label: "Pedidos", width: "70px", align: "right" },
          { label: "Último serviço", width: "220px" },
          { label: "Total", width: "110px", align: "right" },
          { label: "", width: "76px", align: "right" },
        ]}
        hrefs={lista.map((r) => `/clientes/${r.c.id}`)}
        empty="Nenhum cliente encontrado."
        rows={lista.map((r) => [
          <Two key="n" a={r.c.nome} b={r.c.obs || "—"} />,
          r.c.telefone || "—",
          r.c.bairro || "—",
          r.n,
          <span key="u" className="block truncate">
            {r.ultimo}
          </span>,
          brl(r.total),
          <div key="a" className="flex gap-1.5">
            <IconButton icon={MessageCircle} label={`WhatsApp de ${r.c.nome}`} tone="green" href={linkWhatsApp(r.c.telefone)} external />
            <IconButton icon={Eye} label={`Ver ${r.c.nome}`} href={`/clientes/${r.c.id}`} />
          </div>,
        ])}
      />
      <MobileList
        empty="Nenhum cliente encontrado."
        rows={lista.map((r) => ({
          href: `/clientes/${r.c.id}`,
          a: r.c.nome,
          b: `${r.c.telefone || "sem telefone"} · ${r.n === 0 ? (r.orcAberto ? "orçamento aberto" : "nenhum pedido") : plural(r.n, "pedido", "pedidos")}`,
          right: <IconButton icon={MessageCircle} label={`WhatsApp de ${r.c.nome}`} tone="green" href={linkWhatsApp(r.c.telefone)} external />,
        }))}
      />
      {novo && <ClienteModal open onClose={() => setNovo(false)} onSalvo={(id) => router.push(`/clientes/${id}`)} />}
    </>
  );
}
