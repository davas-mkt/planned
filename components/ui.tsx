"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, Plus, Search, X, type LucideIcon } from "lucide-react";
import type { Tone } from "@/lib/types";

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

export function LinkButton({ children, onClick, className = "" }: { children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`text-[13px] font-medium text-accent md:text-sm ${className}`}>
      {children}
    </button>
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

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  icon?: LucideIcon | null;
  className?: string;
  full?: boolean;
  onClick?: () => void;
  href?: string;
  external?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  small?: boolean;
};

export function Button({ children, variant = "primary", icon: Icon = Plus, className = "", full = false, onClick, href, external, type = "button", disabled, small }: ButtonProps) {
  const v =
    variant === "primary"
      ? "bg-btn text-btn-text hover:opacity-90"
      : variant === "danger"
        ? "border border-line bg-surface text-red hover:bg-red-soft"
        : "border border-line bg-surface text-ink hover:bg-surface-muted";
  const size = small ? "px-3 py-1.5 text-[13px] rounded-md" : "px-4 py-3 text-[15px] rounded-lg md:rounded-md md:py-2.5";
  const cls = `inline-flex items-center justify-center gap-2 font-medium transition disabled:opacity-40 ${size} ${v} ${full ? "w-full" : ""} ${className}`;
  const inner = (
    <>
      {Icon && <Icon size={small ? 14 : 16} strokeWidth={1.9} aria-hidden />}
      {children}
    </>
  );
  if (href && external)
    return (
      <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className={cls}>
        {inner}
      </a>
    );
  if (href)
    return (
      <Link href={href} onClick={onClick} className={cls}>
        {inner}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {inner}
    </button>
  );
}

export function IconButton({ icon: Icon, label, tone, onClick, href, external }: { icon: LucideIcon; label: string; tone?: "green" | "red"; onClick?: () => void; href?: string; external?: boolean }) {
  const cls = `inline-flex rounded-md border border-line p-[7px] hover:bg-surface-muted ${tone === "green" ? "text-green" : tone === "red" ? "text-red" : "text-ink"}`;
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const icon = <Icon size={16} strokeWidth={1.75} aria-hidden />;
  if (href)
    return external ? (
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className={cls} onClick={stop}>
        {icon}
      </a>
    ) : (
      <Link href={href} aria-label={label} title={label} className={cls} onClick={stop}>
        {icon}
      </Link>
    );
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cls}
      onClick={(e) => {
        stop(e);
        onClick?.();
      }}
    >
      {icon}
    </button>
  );
}

export function SmallButton({ children, onClick, tone }: { children: ReactNode; onClick: () => void; tone?: "accent" }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`rounded-md border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap hover:bg-surface-muted ${tone === "accent" ? "border-accent text-accent" : "border-line"}`}
    >
      {children}
    </button>
  );
}

/* ---------- Cabeçalho da página ---------- */

export function PageHeader({ title, sub, actions, back, backHref = "/mais", backLabel = "Mais" }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: boolean; backHref?: string; backLabel?: string }) {
  const sempre = backHref !== "/mais";
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end">
      <div className="min-w-0 flex-1 pr-[108px] md:pr-0">
        {back && (
          <Link href={backHref} className={`mb-2 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink ${sempre ? "" : "md:hidden"} print:hidden`}>
            <ChevronLeft size={18} aria-hidden /> {backLabel}
          </Link>
        )}
        <h1 className="text-[28px] font-medium tracking-[-0.015em] md:text-[34px]">{title}</h1>
        {sub && <div className="text-sm text-muted md:text-[15px]">{sub}</div>}
      </div>
      {actions && <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:justify-end print:hidden">{actions}</div>}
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

export type Vista = "Lista" | "Relatório";

export function ViewTabs({ value, onChange }: { value: Vista; onChange: (v: Vista) => void }) {
  return (
    <div role="tablist" className="flex gap-5 border-b border-line md:gap-6">
      {(["Lista", "Relatório"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={t === value}
          onClick={() => onChange(t)}
          className={`-mb-px pb-2 text-sm md:pb-2.5 md:text-[15px] ${t === value ? "border-b-2 border-ink font-medium text-ink" : "text-muted hover:text-ink"}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/* ---------- Filtros e busca ---------- */

export function Filters<T extends string>({
  chips,
  value,
  onChange,
  search,
  busca,
  onBusca,
}: {
  chips: [T, number | null][];
  value: T;
  onChange: (v: T) => void;
  search?: string;
  busca?: string;
  onBusca?: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      {search && onBusca && <SearchField placeholder={search} value={busca ?? ""} onChange={onBusca} className="md:order-2 md:ml-auto md:w-[280px]" />}
      <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
        {chips.map(([label, n]) => {
          const on = label === value;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(label)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium md:px-3.5 md:text-sm ${
                on ? "bg-btn text-btn-text" : "border border-line bg-surface text-ink hover:bg-surface-muted"
              }`}
            >
              {label}
              {n != null && <span className={`font-normal ${on ? "opacity-70" : "text-muted"}`}>{n}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SearchField({ placeholder, value, onChange, className = "" }: { placeholder: string; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <label className={`flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 md:rounded-md md:py-2 ${className}`}>
      <Search size={16} className="text-subtle" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent text-sm outline-none placeholder:text-subtle"
      />
    </label>
  );
}

/* ---------- Tabela (desktop) e lista (celular) ---------- */

export type Col = { label: string; width?: string; align?: "right" };

export function Table({ cols, rows, hrefs, onRow, empty = "Nada por aqui ainda." }: { cols: Col[]; rows: ReactNode[][]; hrefs?: (string | undefined)[]; onRow?: (i: number) => void; empty?: string }) {
  const router = useRouter();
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
        {rows.length === 0 && <div className="border-t border-line px-6 py-8 text-center text-sm text-muted">{empty}</div>}
        {rows.map((r, ri) => {
          const href = hrefs?.[ri];
          const clicavel = !!href || !!onRow;
          return (
            <div
              key={ri}
              onClick={clicavel ? () => (href ? router.push(href) : onRow?.(ri)) : undefined}
              className={`grid items-center gap-4 border-t border-line px-6 py-3.5 text-[15px] ${clicavel ? "cursor-pointer hover:bg-surface-muted" : ""}`}
              style={{ gridTemplateColumns: template }}
            >
              {r.map((cell, ci) => (
                <div key={ci} className={`min-w-0 ${cols[ci].align === "right" ? "flex justify-end text-right" : ""}`}>
                  {cell}
                </div>
              ))}
            </div>
          );
        })}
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

export type MobileRow = { a: ReactNode; b: ReactNode; right?: ReactNode; extra?: ReactNode; href?: string; onClick?: () => void };

export function MobileList({ rows, alwaysShow = false, empty = "Nada por aqui ainda." }: { rows: MobileRow[]; alwaysShow?: boolean; empty?: string }) {
  return (
    <div className={`rounded-[10px] border border-line bg-surface ${alwaysShow ? "" : "md:hidden"}`}>
      {rows.length === 0 && <div className="px-4 py-6 text-center text-sm text-muted">{empty}</div>}
      {rows.map((r, i) => {
        const cls = `flex items-center gap-3 px-4 py-3 text-left ${i ? "border-t border-line" : ""} ${r.href || r.onClick ? "hover:bg-surface-muted" : ""}`;
        // Com href, o título vira um link esticado sobre a linha toda; os botões à direita
        // ficam por cima dele (link dentro de link não é permitido no HTML).
        const titulo = r.href ? (
          <Link href={r.href} className="after:absolute after:inset-0">
            {r.a}
          </Link>
        ) : (
          r.a
        );
        const inner = (
          <>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-medium">{titulo}</div>
              <div className="text-[13px] text-muted">{r.b}</div>
              {r.extra}
            </div>
            {r.right && <div className="relative z-10 flex shrink-0 flex-col items-end gap-1.5 text-right">{r.right}</div>}
          </>
        );
        if (r.href)
          return (
            <div key={i} className={`${cls} relative`}>
              {inner}
            </div>
          );
        if (r.onClick)
          return (
            <div key={i} role="button" tabIndex={0} onClick={r.onClick} onKeyDown={(e) => e.key === "Enter" && r.onClick?.()} className={`${cls} w-full cursor-pointer`}>
              {inner}
            </div>
          );
        return (
          <div key={i} className={cls}>
            {inner}
          </div>
        );
      })}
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
        <div className="h-2 rounded" style={{ width: `${max > 0 ? Math.max(2, (value / max) * 100) : 2}%`, background: color }} />
      </div>
    </div>
  );
}

/** Gráfico de colunas simples. Com muitas colunas, mostra só alguns rótulos
 *  e o valor fica no toque/mouse, para nada se sobrepor. */
export function Colunas({ dados, destaque, fmt }: { dados: { label: string; valor: number; parcial?: boolean }[]; destaque?: string; fmt: (n: number) => string }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));
  const n = dados.length;
  const passoCel = Math.ceil(n / 6);
  const passoPc = Math.ceil(n / 12);
  const valorCel = n <= 6 ? "inline" : "hidden";
  const valorPc = n <= 12 ? "md:inline" : "md:hidden";
  return (
    <div className={`flex items-end pt-3 ${n > 12 ? "gap-1 md:gap-1.5" : "gap-3 md:gap-[18px]"}`} role="img" aria-label={dados.map((d) => `${d.label}: ${fmt(d.valor)}`).join(", ")}>
      {dados.map((d, i) => (
        <div key={`${d.label}-${i}`} title={`${d.label}: ${fmt(d.valor)}`} className="flex min-w-0 flex-1 flex-col items-center gap-2">
          <span className={`${valorCel} ${valorPc} text-center text-[11px] font-medium md:text-xs ${d.parcial ? "text-muted" : ""}`}>{fmt(d.valor)}</span>
          <div
            className="w-full rounded-t"
            style={{
              height: `${Math.max(3, Math.round((d.valor / max) * 200))}px`,
              background: d.parcial ? "var(--line)" : d.label === destaque ? "var(--accent)" : "var(--ink)",
            }}
          />
          <span className={`text-xs whitespace-nowrap text-muted md:text-[13px] ${i % passoCel ? "invisible" : ""} ${i % passoPc ? "md:invisible" : "md:visible"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Formulários ---------- */

const inputCls = "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-ink md:rounded-md disabled:opacity-60";

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export function Input(props: React.ComponentProps<"input">) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputCls} resize-y ${props.className ?? ""}`} />;
}

/** Seleção com seta própria: a seta nativa do navegador fica desalinhada.
 *  `className` vai para o invólucro (largura, colunas do grid). */
export function Select({ options, className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[] }) {
  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      <select {...props} className={`${inputCls} cursor-pointer appearance-none truncate pr-9`}>
        {options.map((o) => {
          const { value, label } = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={value} value={value}>
              {label}
            </option>
          );
        })}
      </select>
      <ChevronDown size={16} strokeWidth={1.9} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`flex h-6 w-10 shrink-0 items-center rounded-full p-[3px] transition-colors ${on ? "justify-end bg-green" : "justify-start bg-line"}`}
    >
      <span className="size-[18px] rounded-full bg-white" />
    </button>
  );
}

/* ---------- Janela (modal) ---------- */

export function Modal({ open, onClose, title, sub, children, footer, wide }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center md:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface shadow-xl md:rounded-xl ${wide ? "md:max-w-[720px]" : "md:max-w-[480px]"}`}
      >
        <div className="flex items-start gap-3 px-5 pt-5 pb-3 md:px-6">
          <div className="flex-1">
            <h2 id={titleId} className="text-lg font-medium">
              {title}
            </h2>
            {sub && <p className="text-[13px] text-muted">{sub}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-md p-1 text-muted hover:bg-surface-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <div className="flex flex-col gap-3.5 overflow-y-auto px-5 pb-4 md:px-6">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2.5 border-t border-line px-5 py-4 md:flex-row md:justify-end md:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="py-4 text-center text-sm text-muted">{children}</p>;
}

/** Linha "rótulo: valor" usada nas telas de detalhe. */
export function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-t border-line py-2.5 text-[15px]">
      <span className="w-[130px] shrink-0 text-sm text-muted">{label}</span>
      <span className="min-w-0 flex-1">{children}</span>
    </div>
  );
}
