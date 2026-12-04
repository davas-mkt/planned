"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navGestao, navPrincipal, navRodape, isActive, type NavItem } from "@/lib/nav";
import { ThemeToggle } from "./ThemeToggle";
import { useBadges } from "./useBadges";
import { useDBTalvez } from "@/lib/store";
import { StatusSalvo } from "./Conta";

function Item({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-md px-3 py-(--menu-item-py) text-[15px] transition-colors ${
        active ? "bg-white/[0.08] font-medium text-[#F4F1EC]" : "text-side-text hover:bg-white/[0.04]"
      }`}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden />
      <span className="flex-1">{item.label}</span>
      {badge != null && (
        <span
          className={`rounded-full px-[7px] py-px text-xs font-medium ${
            item.badgeAccent ? "bg-accent text-white" : "bg-white/10 text-side-text"
          }`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

/**
 * Menu e conteúdo rolam cada um por conta própria. Com o mouse em cima do menu, a
 * rolagem mexe só nele: ao chegar no fim (ou quando o menu cabe inteiro na janela),
 * ela é descartada em vez de passar para a página.
 */
function useRolagemSoNoMenu() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const aoRodar = (e: WheelEvent) => {
      if (e.ctrlKey) return; // zoom com pinça ou Ctrl+roda continua funcionando
      const noTopo = menu.scrollTop <= 0;
      const noFim = menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 1;
      if ((e.deltaY < 0 && noTopo) || (e.deltaY > 0 && noFim)) e.preventDefault();
    };
    menu.addEventListener("wheel", aoRodar, { passive: false });
    return () => menu.removeEventListener("wheel", aoRodar);
  }, []);
  return ref;
}

export function Sidebar() {
  const pathname = usePathname();
  const badges = useBadges();
  const config = useDBTalvez()?.config;
  const ref = useRolagemSoNoMenu();
  return (
    <aside
      ref={ref}
      className="menu-lateral print:hidden sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col overflow-y-auto overscroll-contain bg-side px-4 pt-(--menu-pt) pb-(--menu-pb) [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin] md:flex"
    >
      <div className="px-3 pb-(--menu-topo-pb)">
        <div className="text-[26px] font-medium tracking-[-0.01em] text-[#F4F1EC]">{config?.nome ?? "Planned"}</div>
        <div className="text-[13px] text-side-muted">{config?.slogan ?? "Marcenaria sob medida"}</div>
      </div>
      <nav aria-label="Menu principal" className="flex flex-1 flex-col gap-(--menu-gap)">
        {navPrincipal.map((i) => (
          <Item key={i.href} item={i} active={isActive(pathname, i.href)} badge={badges[i.href]} />
        ))}
        <div className="px-3 pt-(--menu-secao-pt) pb-1.5 text-[11px] font-medium tracking-[0.08em] text-side-muted uppercase">Gestão</div>
        {navGestao.map((i) => (
          <Item key={i.href} item={i} active={isActive(pathname, i.href)} badge={badges[i.href]} />
        ))}
        <div className="flex-1" />
        <div className="flex flex-col gap-(--menu-rodape-pb) pb-(--menu-rodape-pb)">
          <StatusSalvo />
          <ThemeToggle variant="side" />
        </div>
        {navRodape.map((i) => (
          <Item key={i.href} item={i} active={isActive(pathname, i.href)} badge={badges[i.href]} />
        ))}
      </nav>
    </aside>
  );
}
