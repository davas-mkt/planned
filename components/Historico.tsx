"use client";

// Lista do histórico (quem fez o quê), usada na tela Histórico e no quadro
// "Histórico" do pedido e do orçamento. Só administradores veem.

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useConta, useDBTalvez } from "@/lib/store";
import { descrever, horaDe, listarHistorico, rotuloDia, type Registro } from "@/lib/historico";
import { Card, CardHead } from "./ui";

function Iniciais({ nome, email }: { nome: string; email: string }) {
  const base = (nome || email || "?").trim();
  const letras = base
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gray-soft text-[12px] font-medium text-muted">{letras || "?"}</span>;
}

export function ListaHistorico({ registros, compacta = false }: { registros: Registro[]; compacta?: boolean }) {
  const db = useDBTalvez();
  let dia = "";
  return (
    <ol className="flex flex-col">
      {registros.map((r) => {
        const f = descrever(r, db);
        const d = rotuloDia(r.em);
        const cab = !compacta && d !== dia;
        dia = d;
        const quem = r.nome || r.email || "Sistema";
        const linha = (
          <div className="flex items-start gap-3 py-3">
            <Iniciais nome={r.nome} email={r.email} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-snug text-ink">
                <span className="font-medium">{quem}</span> {f.texto}
              </p>
              {f.detalhes.length > 0 && (
                <ul className="pt-1 text-[13px] leading-snug text-muted">
                  {f.detalhes.slice(0, 4).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                  {f.detalhes.length > 4 && <li>e mais {f.detalhes.length - 4} alterações</li>}
                </ul>
              )}
              <p className="pt-0.5 text-[12px] text-subtle">{compacta ? `${rotuloDia(r.em)}, ${horaDe(r.em)}` : horaDe(r.em)}</p>
            </div>
            {f.href && <ChevronRight size={16} className="mt-1 shrink-0 text-subtle" aria-hidden />}
          </div>
        );
        return (
          <li key={r.id}>
            {cab && <div className="pt-4 pb-1 text-[13px] font-medium text-muted first:pt-0">{d}</div>}
            <div className="border-b border-line last:border-0">
              {f.href ? (
                <Link href={f.href} className="-mx-2 block rounded-md px-2 hover:bg-surface-muted">
                  {linha}
                </Link>
              ) : (
                linha
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Quadro "Histórico" dentro do pedido ou do orçamento (só admin, só com banco). */
export function HistoricoDoItem({ tabela, id }: { tabela: "pedidos" | "orcamentos"; id: string }) {
  const { modo, perfil } = useConta();
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [erro, setErro] = useState(false);
  const mostrar = modo === "nuvem" && perfil?.papel === "admin";

  useEffect(() => {
    if (!mostrar) return;
    listarHistorico({ pedidoOuRegistro: { tabela, id }, ate: 19 })
      .then(setLista)
      .catch(() => setErro(true));
  }, [mostrar, tabela, id]);

  if (!mostrar) return null;
  return (
    <Card>
      <CardHead title="Histórico" sub="Quem mexeu neste item" action={lista && lista.length >= 20 ? "Ver tudo" : undefined} href={lista && lista.length >= 20 ? "/historico" : undefined} />
      {erro ? (
        <p className="pt-2 text-[14px] text-muted">Não foi possível carregar o histórico.</p>
      ) : lista === null ? (
        <p className="pt-2 text-[14px] text-muted">Carregando…</p>
      ) : lista.length === 0 ? (
        <p className="pt-2 text-[14px] text-muted">Nenhuma alteração registrada ainda.</p>
      ) : (
        <div className="pt-1">
          <ListaHistorico registros={lista} compacta />
        </div>
      )}
    </Card>
  );
}
