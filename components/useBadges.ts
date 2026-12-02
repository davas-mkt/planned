"use client";

import { useDBTalvez } from "@/lib/store";
import { pedidoAberto, situacaoParcela } from "@/lib/regras";

/** Números ao lado dos itens do menu. */
export function useBadges(): Record<string, number | undefined> {
  const db = useDBTalvez();
  if (!db) return {};
  const enviados = db.orcamentos.filter((o) => o.situacao === "Enviado").length;
  const abertos = db.pedidos.filter((p) => pedidoAberto(p, db.config)).length;
  const vencidos = db.parcelas.filter((x) => situacaoParcela(x, db) === "Vencido").length;
  const acabando = db.materiais.filter((m) => m.qtd < m.minimo).length;
  const nz = (n: number) => (n > 0 ? n : undefined);
  return { "/orcamentos": nz(enviados), "/pedidos": nz(abertos), "/recebimentos": nz(vencidos), "/estoque": nz(acabando) };
}
