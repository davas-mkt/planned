"use client";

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
      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors ${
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

export function Sidebar() {
  const pathname = usePathname();
  const badges = useBadges();
  const config = useDBTalvez()?.config;
  return (
    <aside className="print:hidden sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col gap-1 bg-side px-4 pt-7 pb-6 md:flex">
      <div className="px-3 pb-7">
        <div className="text-[26px] font-medium tracking-[-0.01em] text-[#F4F1EC]">{config?.nome ?? "Planned"}</div>
        <div className="text-[13px] text-side-muted">{config?.slogan ?? "Marcenaria sob medida"}</div>
      </div>
      <nav aria-label="Menu principal" className="flex flex-1 flex-col gap-1">
        {navPrincipal.map((i) => (
          <Item key={i.href} item={i} active={isActive(pathname, i.href)} badge={badges[i.href]} />
        ))}
        <div className="px-3 pt-5 pb-1.5 text-[11px] font-medium tracking-[0.08em] text-side-muted uppercase">Gestão</div>
        {navGestao.map((i) => (
          <Item key={i.href} item={i} active={isActive(pathname, i.href)} badge={badges[i.href]} />
        ))}
        <div className="flex-1" />
        <div className="flex flex-col gap-3 pb-3">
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
