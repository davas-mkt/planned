"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

/**
 * Botão só com ícone para trocar entre modo claro e escuro: sol no claro, lua no escuro.
 * Qual ícone aparece é decidido pelo CSS (classe .dark no <html>), então não pisca ao
 * carregar. A animação de troca (em app/globals.css, .botao-tema) só roda depois do
 * primeiro clique, para não animar ao abrir a página.
 */
export function BotaoTema({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [animar, setAnimar] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setAnimar(true);
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
      }}
      aria-label="Trocar entre modo claro e escuro"
      title="Trocar entre modo claro e escuro"
      data-animar={animar || undefined}
      className={`botao-tema grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-ink print:hidden ${className}`}
    >
      <Sun size={19} strokeWidth={1.75} aria-hidden className="icone-sol" />
      <Moon size={18} strokeWidth={1.75} aria-hidden className="icone-lua" />
    </button>
  );
}
