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
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number; badgeAccent?: boolean };

export const navPrincipal: NavItem[] = [
  { href: "/", label: "Início", icon: Home },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText, badge: 4, badgeAccent: true },
  { href: "/pedidos", label: "Pedidos", icon: Package, badge: 7 },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/recebimentos", label: "Recebimentos", icon: Banknote, badge: 2 },
];

export const navGestao: NavItem[] = [
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/estoque", label: "Estoque", icon: Layers },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
];

export const navRodape: NavItem[] = [
  { href: "/configuracoes", label: "Configurações", icon: Settings },
  { href: "/ajuda", label: "Ajuda", icon: CircleHelp },
];

// Itens que no celular ficam dentro de "Mais"
export const navMais: NavItem[] = [navPrincipal[4], ...navGestao, ...navRodape];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
