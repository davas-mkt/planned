import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, Plus, Search, type LucideIcon } from "lucide-react";
import type { Tone } from "@/lib/data";

/* ---------- Básicos ---------- */

export function Card({ children, className = "", pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <section className={`rounded-[10px] border border-line bg-surface ${pad ? "p-4 md:p-6" : ""} ${className}`}>{children}</section>;
}

export function CardHead({ title, sub, action, href }: { title: string; sub?: string; action?: ReactNode | string; href?: string }) {
  return (
    <div className="flex items-center gap-3 pb-2.5">
      <div className="flex-1">
        <h2 className="text-[17px] font-medium md:text-lg">{title}</h2>
        {sub && <p className="text-[13px] text-muted md:text-sm">{sub}</p>}
      </div>
      {typeof action === "string" ? (
        <Link href={href ?? "#"} className="text-[13px] font-medium text-accent md:text-sm">
          {action}
        </Link>
      ) : (
        action
      )}
    </div>
  );
}

const toneClass: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent",
  green: "bg-green-soft text-green",
  red: "bg-red-soft text-red",
  gray: "bg-gray-soft text-muted",
  blue: "bg-blue-soft text-blue",
};

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap md:px-2.5 md:text-[13px] ${toneClass[tone]}`}>{children}</span>;
}

export function Button({
  children,
  variant = "primary",
  icon: Icon = Plus,
  className = "",
  full = false,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary";
  icon?: LucideIcon | null;
  className?: string;
  full?: boolean;
}) {
  const v = variant === "primary" ? "bg-btn text-btn-text hover:opacity-90" : "border border-line bg-surface text-ink hover:bg-surface-muted";
  return (
    <button type="button" className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-[15px] font-medium transition md:rounded-md md:py-2.5 ${v} ${full ? "w-full" : ""} ${className}`}>
      {Icon && <Icon size={16} strokeWidth={1.9} aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, tone }: { icon: LucideIcon; label: string; tone?: "green" }) {
  return (
    <button type="button" aria-label={label} className={`rounded-md border border-line p-[7px] hover:bg-surface-muted ${tone === "green" ? "text-green" : "text-ink"}`}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

/* ---------- Cabeçalho da página ---------- */

export function PageHeader({ title, sub, actions, back }: { title: string; sub?: string; actions?: ReactNode; back?: boolean }) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end">
      <div className="flex-1">
        {back && (
          <Link href="/mais" className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-muted md:hidden">
            <ChevronLeft size={18} aria-hidden /> Mais
          </Link>
        )}
        <h1 className="text-[28px] font-medium tracking-[-0.015em] md:text-[34px]">{title}</h1>
        {sub && <p className="text-sm text-muted md:text-[15px]">{sub}</p>}
      </div>
      {actions && <div className="flex flex-col gap-2.5 md:flex-row">{actions}</div>}
    </header>
  );
}

/* ---------- Resumo ---------- */

export type Kpi = { label: string; value: string; note?: string; alert?: boolean; positive?: boolean };

export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
      {items.map((k) => (
        <div key={k.label} className="flex flex-col gap-1 rounded-[10px] border border-line bg-surface p-3.5 md:p-[22px]">
          <span className="text-xs text-muted md:text-sm">{k.label}</span>
          <span className={`text-[22px] font-medium tracking-[-0.015em] md:text-[30px] ${k.positive ? "text-green" : ""}`}>{k.value}</span>
          {k.note && <span className={`text-xs md:text-[13px] ${k.alert ? "font-medium text-red" : "text-muted"}`}>{k.note}</span>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Abas Lista / Relatório ---------- */

export function ViewTabs({ active = "Lista" }: { active?: "Lista" | "Relatório" }) {
  return (
    <div role="tablist" className="flex gap-5 border-b border-line md:gap-6">
      {(["Lista", "Relatório"] as const).map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={t === active}
          className={`-mb-px pb-2 text-sm md:pb-2.5 md:text-[15px] ${t === active ? "border-b-2 border-ink font-medium text-ink" : "text-muted"}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/* ---------- Filtros e busca ---------- */

export function Filters({ chips, search }: { chips: [string, number | null][]; search?: string }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      {search && <SearchField placeholder={search} className="md:order-2 md:ml-auto md:w-[280px]" />}
      <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
        {chips.map(([label, n], i) => (
          <button
            key={label}
            type="button"
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium md:px-3.5 md:text-sm ${
              i === 0 ? "bg-btn text-btn-text" : "border border-line bg-surface text-ink"
            }`}
          >
            {label}
            {n != null && <span className={`font-normal ${i === 0 ? "opacity-70" : "text-muted"}`}>{n}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SearchField({ placeholder, className = "" }: { placeholder: string; className?: string }) {
  return (
    <label className={`flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 md:rounded-md md:py-2 ${className}`}>
      <Search size={16} className="text-subtle" aria-hidden />
      <input placeholder={placeholder} className="w-full bg-transparent text-sm outline-none placeholder:text-subtle" />
    </label>
  );
}

/* ---------- Tabela (desktop) e lista (celular) ---------- */

export type Col = { label: string; width?: string; align?: "right" };

export function Table({ cols, rows }: { cols: Col[]; rows: ReactNode[][] }) {
  const template = cols.map((c) => c.width ?? "minmax(0,1fr)").join(" ");
  return (
    <div className="hidden overflow-x-auto rounded-[10px] border border-line bg-surface md:block">
      <div className="min-w-[880px]">
        <div className="grid items-center gap-4 px-6 pt-3.5 pb-3" style={{ gridTemplateColumns: template }}>
          {cols.map((c, i) => (
            <span key={i} className={`text-[11px] font-medium tracking-[0.06em] text-muted uppercase ${c.align === "right" ? "text-right" : ""}`}>
              {c.label}
            </span>
          ))}
        </div>
        {rows.map((r, ri) => (
          <div key={ri} className="grid items-center gap-4 border-t border-line px-6 py-3.5 text-[15px]" style={{ gridTemplateColumns: template }}>
            {r.map((cell, ci) => (
              <div key={ci} className={`min-w-0 ${cols[ci].align === "right" ? "flex justify-end text-right" : ""}`}>
                {cell}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Two({ a, b }: { a: ReactNode; b: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="truncate font-medium">{a}</div>
      <div className="truncate text-[13px] text-muted">{b}</div>
    </div>
  );
}

export type MobileRow = { a: ReactNode; b: ReactNode; right?: ReactNode; extra?: ReactNode };

export function MobileList({ rows, alwaysShow = false }: { rows: MobileRow[]; alwaysShow?: boolean }) {
  return (
    <div className={`rounded-[10px] border border-line bg-surface ${alwaysShow ? "" : "md:hidden"}`}>
      {rows.map((r, i) => (
        <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i ? "border-t border-line" : ""}`}>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-medium">{r.a}</div>
            <div className="text-[13px] text-muted">{r.b}</div>
            {r.extra}
          </div>
          {r.right && <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">{r.right}</div>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Barras ---------- */

export function HBar({ label, value, max, text, color }: { label: string; value: number; max: number; text: string; color: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex text-sm">
        <span className="flex-1">{label}</span>
        <span className="font-medium">{text}</span>
      </div>
      <div className="h-2 rounded bg-track">
        <div className="h-2 rounded" style={{ width: `${Math.max(2, (value / max) * 100)}%`, background: color }} />
      </div>
    </div>
  );
}
