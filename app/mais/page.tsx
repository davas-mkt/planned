"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { navMais } from "@/lib/nav";
import { useBadges } from "@/components/useBadges";
import { CartaoConta } from "@/components/Conta";

// Tela do celular com os módulos que não cabem na barra inferior.
export default function Mais() {
  const badges = useBadges();
  return (
    <>
      <PageHeader title="Mais" sub="Todos os módulos do sistema" />
      <div className="rounded-[10px] border border-line bg-surface">
        {navMais.map((i, idx) => {
          const Icon = i.icon;
          return (
            <Link key={i.href} href={i.href} className={`flex items-center gap-3.5 px-4 py-3.5 ${idx ? "border-t border-line" : ""}`}>
              <Icon size={20} strokeWidth={1.75} className="text-muted" aria-hidden />
              <span className="flex-1 text-[15px]">{i.label}</span>
              {badges[i.href] != null && <span className="rounded-full bg-gray-soft px-2 text-xs font-medium text-muted">{badges[i.href]}</span>}
              <ChevronRight size={18} className="text-subtle" aria-hidden />
            </Link>
          );
        })}
      </div>
      <Card className="flex flex-col gap-3">
        <span className="text-[15px] font-medium">Aparência</span>
        <ThemeToggle variant="page" showSystem />
      </Card>
      <CartaoConta />
    </>
  );
}
