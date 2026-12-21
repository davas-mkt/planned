// Módulos do sistema que podem ser liberados para cada pessoa da equipe.
// As mesmas chaves ficam gravadas em equipe.permissoes (Supabase) e são conferidas
// pela função "equipe" (supabase/functions/equipe). Ao criar um módulo novo, inclua aqui e lá.

export type Modulo =
  | "inicio"
  | "orcamentos"
  | "pedidos"
  | "compras"
  | "clientes"
  | "recebimentos"
  | "agenda"
  | "financeiro"
  | "estoque"
  | "relatorios"
  | "configuracoes";

export type Papel = "admin" | "colaborador";

export type Perfil = {
  email: string;
  nome: string;
  cargo: string;
  papel: Papel;
  permissoes: Modulo[];
};

export const MODULOS: { chave: Modulo; label: string; href: string; dica: string }[] = [
  { chave: "inicio", label: "Início", href: "/", dica: "Resumo do dia, valores a receber e pendências" },
  { chave: "orcamentos", label: "Orçamentos", href: "/orcamentos", dica: "Criar, enviar e acompanhar orçamentos" },
  { chave: "pedidos", label: "Pedidos", href: "/pedidos", dica: "Pedidos fechados e etapas da produção" },
  { chave: "compras", label: "Compras", href: "/compras", dica: "Compras de material e fornecedores" },
  { chave: "clientes", label: "Clientes", href: "/clientes", dica: "Cadastro e histórico dos clientes" },
  { chave: "recebimentos", label: "Recebimentos", href: "/recebimentos", dica: "Parcelas a receber e pagamentos" },
  { chave: "agenda", label: "Agenda", href: "/agenda", dica: "Visitas, medições, montagens e entregas" },
  { chave: "financeiro", label: "Financeiro", href: "/financeiro", dica: "Despesas, contas e fluxo de caixa" },
  { chave: "estoque", label: "Estoque", href: "/estoque", dica: "Materiais, entradas e saídas" },
  { chave: "relatorios", label: "Relatórios", href: "/relatorios", dica: "Faturamento, lucro e desempenho" },
  { chave: "configuracoes", label: "Configurações", href: "/configuracoes", dica: "Dados da empresa, formas de pagamento e etapas" },
];

export const TODOS: Modulo[] = MODULOS.map((m) => m.chave);

/** Atalhos para marcar as permissões de uma vez. */
export const PRESETS: { nome: string; modulos: Modulo[] }[] = [
  { nome: "Tudo", modulos: TODOS },
  { nome: "Vendas", modulos: ["inicio", "orcamentos", "clientes", "agenda", "pedidos"] },
  { nome: "Produção", modulos: ["pedidos", "agenda", "estoque", "compras"] },
  { nome: "Financeiro", modulos: ["inicio", "recebimentos", "financeiro", "relatorios", "compras"] },
];

/** Perfil do modo de teste (sem banco): acesso total. */
export const PERFIL_LOCAL: Perfil = { email: "", nome: "Proprietário", cargo: "Proprietário", papel: "admin", permissoes: TODOS };

/** Rotas que qualquer pessoa logada pode abrir. */
const LIVRES = ["/ajuda", "/mais", "/convite"];
/** Rotas que pertencem a um módulo mas ficam fora do prefixo dele. */
const EXTRAS: Record<string, Modulo> = { "/fornecedores": "compras" };

export function moduloDaRota(pathname: string): Modulo | "equipe" | null {
  // A tela inicial é de todos: sem o módulo Início, ela mostra o "Meu dia".
  if (pathname === "/") return null;
  if (pathname.startsWith("/equipe") || pathname.startsWith("/historico")) return "equipe";
  if (LIVRES.some((r) => pathname.startsWith(r))) return null;
  for (const [rota, m] of Object.entries(EXTRAS)) if (pathname.startsWith(rota)) return m;
  const m = MODULOS.find((x) => x.href !== "/" && pathname.startsWith(x.href));
  return m ? m.chave : null;
}

export function pode(perfil: Perfil | null, alvo: Modulo | "equipe" | null) {
  if (!alvo) return true;
  if (!perfil) return false;
  if (perfil.papel === "admin") return true;
  if (alvo === "equipe") return false;
  return perfil.permissoes.includes(alvo);
}

export function podeRota(perfil: Perfil | null, pathname: string) {
  return pode(perfil, moduloDaRota(pathname));
}

/** Primeira tela que a pessoa pode abrir (quando Início não está liberado). */
export function primeiraRota(perfil: Perfil | null) {
  return MODULOS.find((m) => pode(perfil, m.chave))?.href ?? "/ajuda";
}
