// Busca geral: procura em clientes, orçamentos, pedidos, compras, fornecedores e materiais.
// Ignora acentos e maiúsculas; todas as palavras digitadas precisam aparecer no item.
// Telefone e número (orçamento 142, pedido #087) também são encontrados.

import type { DB } from "./types";
import type { Modulo } from "./permissoes";
import { brl, fmtData } from "./format";
import { numeroFmt, valorCompra } from "./regras";

export type Grupo = "Clientes" | "Orçamentos" | "Pedidos" | "Compras" | "Fornecedores" | "Materiais";

export type Resultado = {
  chave: string;
  grupo: Grupo;
  titulo: string;
  sub: string;
  /** Tela de destino. Com `abrir`, a tela abre a janela do item. */
  href: string;
  abrir?: string;
  modulo: Modulo;
  pontos: number;
};

export const ORDEM_GRUPOS: Grupo[] = ["Clientes", "Orçamentos", "Pedidos", "Compras", "Fornecedores", "Materiais"];

export function normalizar(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const digitos = (s: string) => s.replace(/\D/g, "");

/**
 * Pontua um item: 0 = não bate. Quanto maior, mais no topo.
 * `principal` é o nome/título (pesa mais); `extras` são os outros campos.
 */
function pontuar(palavras: string[], principal: string, extras: string[], numero?: number, telefone?: string) {
  const p = normalizar(principal);
  const tudo = `${p} ${normalizar(extras.join(" "))}`;
  const consulta = palavras.join(" ");
  const so = digitos(consulta);

  // Número do documento: "142", "#142", "orcamento 142", "087".
  if (numero != null && so && so.length <= 6 && palavras.every((w) => /^#?\d+$/.test(w) || "orcamento pedido compra no n".includes(w))) {
    if (Number(so) === numero) return 120;
  }
  // Telefone: pelo menos 4 dígitos seguidos.
  if (telefone && so.length >= 4 && /^[\d\s()+-]+$/.test(consulta) && digitos(telefone).includes(so)) return 90;

  if (!palavras.every((w) => tudo.includes(w))) return 0;
  let pontos = 10;
  if (p === consulta) pontos += 60;
  else if (p.startsWith(consulta)) pontos += 40;
  else if (p.split(/\s+/).some((t) => t.startsWith(palavras[0]))) pontos += 25;
  else if (palavras.every((w) => p.includes(w))) pontos += 15;
  return pontos;
}

export function buscar(db: DB, consulta: string, pode: (m: Modulo) => boolean, limitePorGrupo = 5): Resultado[] {
  const palavras = normalizar(consulta)
    .replace(/[#º°]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!palavras.length) return [];

  const cliente = new Map(db.clientes.map((c) => [c.id, c]));
  const fornecedor = new Map(db.fornecedores.map((f) => [f.id, f]));
  const material = new Map(db.materiais.map((m) => [m.id, m]));
  const out: Resultado[] = [];

  if (pode("clientes"))
    for (const c of db.clientes) {
      const pontos = pontuar(palavras, c.nome, [c.bairro, c.endereco, c.obs], undefined, c.telefone);
      if (pontos)
        out.push({
          chave: `c-${c.id}`,
          grupo: "Clientes",
          titulo: c.nome,
          sub: [c.telefone, c.bairro].filter(Boolean).join(" · ") || "Cliente",
          href: `/clientes/${c.id}`,
          modulo: "clientes",
          pontos,
        });
    }

  if (pode("orcamentos"))
    for (const o of db.orcamentos) {
      const cli = cliente.get(o.clienteId);
      const pontos = pontuar(palavras, o.titulo, [cli?.nome ?? "", o.descricao, o.situacao, `orcamento ${o.numero}`], o.numero, cli?.telefone);
      if (pontos)
        out.push({
          chave: `o-${o.id}`,
          grupo: "Orçamentos",
          titulo: `Nº ${numeroFmt(o.numero)} · ${o.titulo}`,
          sub: [cli?.nome, o.situacao, brl(o.valor)].filter(Boolean).join(" · "),
          href: `/orcamentos/${o.id}`,
          modulo: "orcamentos",
          pontos,
        });
    }

  if (pode("pedidos"))
    for (const p of db.pedidos) {
      const cli = cliente.get(p.clienteId);
      const pontos = pontuar(palavras, p.titulo, [cli?.nome ?? "", p.descricao, p.etapa, p.obs, `pedido ${p.numero}`], p.numero, cli?.telefone);
      if (pontos)
        out.push({
          chave: `p-${p.id}`,
          grupo: "Pedidos",
          titulo: `Nº ${numeroFmt(p.numero)} · ${p.titulo}`,
          sub: [cli?.nome, p.etapa, p.entregueEm ? `entregue ${fmtData(p.entregueEm)}` : p.entrega ? `entrega ${fmtData(p.entrega)}` : ""].filter(Boolean).join(" · "),
          href: `/pedidos/${p.id}`,
          modulo: "pedidos",
          pontos,
        });
    }

  if (pode("compras")) {
    for (const c of db.compras) {
      const forn = fornecedor.get(c.fornecedorId);
      const itens = c.itens.map((i) => material.get(i.materialId)?.nome ?? "");
      const pontos = pontuar(palavras, forn?.nome ?? "Compra", [...itens, c.obs, `compra ${c.numero}`], c.numero);
      if (pontos)
        out.push({
          chave: `co-${c.id}`,
          grupo: "Compras",
          titulo: `Compra Nº ${numeroFmt(c.numero)} · ${forn?.nome ?? "Fornecedor"}`,
          sub: [fmtData(c.data), brl(valorCompra(c)), itens.filter(Boolean).slice(0, 2).join(", ")].filter(Boolean).join(" · "),
          href: "/compras",
          abrir: c.id,
          modulo: "compras",
          pontos,
        });
    }
    for (const f of db.fornecedores) {
      const pontos = pontuar(palavras, f.nome, [f.contato, f.obs], undefined, f.telefone);
      if (pontos)
        out.push({
          chave: `f-${f.id}`,
          grupo: "Fornecedores",
          titulo: f.nome,
          sub: [f.telefone, f.contato].filter(Boolean).join(" · ") || "Fornecedor",
          href: "/fornecedores",
          abrir: f.id,
          modulo: "compras",
          pontos,
        });
    }
  }

  if (pode("estoque"))
    for (const m of db.materiais) {
      const pontos = pontuar(palavras, m.nome, [m.detalhe, m.categoria]);
      if (pontos)
        out.push({
          chave: `m-${m.id}`,
          grupo: "Materiais",
          titulo: m.nome,
          sub: [m.detalhe, `${String(m.qtd).replace(".", ",")} ${m.un} em estoque`].filter(Boolean).join(" · "),
          href: "/estoque",
          abrir: m.id,
          modulo: "estoque",
          pontos,
        });
    }

  // Melhores primeiro dentro de cada grupo; grupos ordenados pelo melhor resultado.
  const porGrupo = new Map<Grupo, Resultado[]>();
  for (const r of out.sort((a, b) => b.pontos - a.pontos)) {
    const lista = porGrupo.get(r.grupo) ?? [];
    if (lista.length < limitePorGrupo) lista.push(r);
    porGrupo.set(r.grupo, lista);
  }
  return [...porGrupo.entries()]
    .sort((a, b) => b[1][0].pontos - a[1][0].pontos || ORDEM_GRUPOS.indexOf(a[0]) - ORDEM_GRUPOS.indexOf(b[0]))
    .flatMap(([, l]) => l);
}
