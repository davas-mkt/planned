import {
  Home,
  FileText,
  Package,
  Users,
  Banknote,
  CalendarDays,
  Wallet,
  Layers,
  ShoppingCart,
  BarChart3,
  Settings,
  CircleHelp,
  UserCog,
  History,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; badgeAccent?: boolean };

export const navPrincipal: NavItem[] = [
  { href: "/", label: "Início", icon: Home },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText, badgeAccent: true },
  { href: "/pedidos", label: "Pedidos", icon: Package },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/recebimentos", label: "Recebimentos", icon: Banknote },
];

export const navGestao: NavItem[] = [
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/estoque", label: "Estoque", icon: Layers },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
];

export const navRodape: NavItem[] = [
  { href: "/equipe", label: "Equipe", icon: UserCog },
  { href: "/historico", label: "Histórico", icon: History },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
  { href: "/ajuda", label: "Ajuda", icon: CircleHelp },
];

// Celular: barra inferior fixa com estes 4 (mais o botão "Mais"); o resto vai para a tela "Mais",
// na mesma ordem do menu lateral.
const naBarraDoCelular = ["/", "/orcamentos", "/pedidos", "/clientes"];
export const navBarraCelular: NavItem[] = navPrincipal.filter((i) => naBarraDoCelular.includes(i.href));
export const navMais: NavItem[] = [...navPrincipal, ...navGestao, ...navRodape].filter((i) => !naBarraDoCelular.includes(i.href));

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
