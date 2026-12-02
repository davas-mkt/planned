"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor } from "lucide-react";

const options = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Escuro", icon: Moon },
  { value: "system", label: "Automático", icon: Monitor },
] as const;

/** Seletor de tema. `variant="side"` para o menu lateral escuro, `"page"` para usar nas telas. */
export function ThemeToggle({ variant = "side", showSystem = false }: { variant?: "side" | "page"; showSystem?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = mounted ? theme : undefined;
  const list = showSystem ? options : options.filter((o) => o.value !== "system");

  const wrap =
    variant === "side"
      ? "flex gap-1 rounded-md bg-white/[0.06] p-1"
      : "flex gap-1 rounded-lg bg-gray-soft p-1";

  return (
    <div role="radiogroup" aria-label="Aparência" className={wrap}>
      {list.map(({ value, label, icon: Icon }) => {
        const on = current === value;
        const base = "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded px-2 py-1.5 text-[13px] font-medium transition-colors";
        const style =
          variant === "side"
            ? on
              ? "bg-white/10 text-[#F4F1EC]"
              : "text-side-muted hover:text-side-text"
            : on
              ? "bg-surface text-ink shadow-[0_1px_0_var(--line)]"
              : "text-muted hover:text-ink";
        return (
          <button key={value} type="button" role="radio" aria-checked={on} onClick={() => setTheme(value)} className={`${base} ${style}`}>
            <Icon size={15} strokeWidth={1.75} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
