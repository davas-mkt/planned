"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

/**
 * Interruptor de tema: sol e lua lado a lado, com uma bolinha que desliza para o modo ativo.
 * Qual lado fica marcado é decidido pelo CSS (classe .dark no <html>), então não pisca ao
 * carregar. O deslize (em app/globals.css, .botao-tema) só anima depois do primeiro clique.
 */
/** `className` deve trazer a posição (ex.: "absolute top-3 right-3"): a bolinha se posiciona dentro do botão. */
export function BotaoTema({ className = "relative" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [animar, setAnimar] = useState(false);
  const escuro = resolvedTheme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={escuro}
      onClick={() => {
        setAnimar(true);
        setTheme(escuro ? "light" : "dark");
      }}
      aria-label="Modo escuro"
      title={escuro ? "Mudar para o modo claro" : "Mudar para o modo escuro"}
      data-animar={animar || undefined}
      className={`botao-tema flex h-8 w-[62px] shrink-0 items-center rounded-full border border-line bg-surface p-[3px] shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:border-ink/25 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none print:hidden ${className}`}
    >
      <span aria-hidden className="tema-bolinha absolute top-[2px] left-[3px] size-[26px] rounded-full bg-btn" />
      <span aria-hidden className="tema-sol relative z-10 grid flex-1 place-items-center">
        <Sun size={15} strokeWidth={2} />
      </span>
      <span aria-hidden className="tema-lua relative z-10 grid flex-1 place-items-center">
        <Moon size={14} strokeWidth={2} />
      </span>
    </button>
  );
}
