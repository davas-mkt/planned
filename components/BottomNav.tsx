"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { navBarraCelular, navMais, isActive } from "@/lib/nav";
import { useBadges } from "./useBadges";
import { usePode } from "@/lib/store";

const tabs = [
  ...navBarraCelular.map((i) => ({ ...i, match: [i.href] })),
  { href: "/mais", label: "Mais", icon: MoreHorizontal, badgeAccent: false, match: ["/mais", ...navMais.map((i) => i.href)] },
];

export function BottomNav() {
  const pathname = usePathname();
  const badges = useBadges();
  const pode = usePode();
  const visiveis = tabs.filter((t) => t.href === "/mais" || pode(t.href));
  return (
    <nav
      aria-label="Navegação"
      className="print:hidden fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface px-2 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+14px)] md:hidden"
    >
      {visiveis.map((t) => {
        const on = t.match.some((m) => isActive(pathname, m));
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] ${on ? "font-medium text-ink" : "text-subtle"}`}
          >
            <span className="relative">
              <Icon size={22} strokeWidth={1.75} aria-hidden />
              {badges[t.href] != null && t.badgeAccent && (
                <span className="absolute -top-1 left-3.5 rounded-full bg-accent px-[5px] text-[10px] font-medium text-white">{badges[t.href]}</span>
              )}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
