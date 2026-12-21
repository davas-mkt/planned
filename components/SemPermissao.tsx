"use client";

import { Lock } from "lucide-react";
import { Button } from "./ui";

/** Tela aberta por quem não tem permissão para este módulo. */
export function SemPermissao({ voltar }: { voltar: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[10px] border border-line bg-surface px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-gray-soft text-muted">
        <Lock size={22} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <h1 className="text-lg font-medium">Você não tem acesso a esta área</h1>
        <p className="pt-1 text-[15px] text-muted">Se precisar dela, peça ao administrador para liberar.</p>
      </div>
      <Button href={voltar} icon={null}>
        Voltar
      </Button>
    </div>
  );
}
