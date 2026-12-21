"use client";

// Peças do modo nuvem: status de gravação, aviso de erro e conta logada.
// No modo local nada disso aparece.

import { Check, CloudOff, LogOut, RefreshCw } from "lucide-react";
import { useConta } from "@/lib/store";
import { Button, Card, CardHead } from "./ui";

export function StatusSalvo() {
  const { modo, status } = useConta();
  if (modo !== "nuvem") return null;
  const txt = status === "salvando" ? "Salvando…" : status === "erro" ? "Não salvo" : "Tudo salvo";
  const Icon = status === "salvando" ? RefreshCw : status === "erro" ? CloudOff : Check;
  return (
    <div className={`flex items-center gap-2 px-3 text-[13px] ${status === "erro" ? "text-[#F2A38A]" : "text-side-muted"}`} aria-live="polite">
      <Icon size={14} strokeWidth={2} className={status === "salvando" ? "animate-spin" : ""} aria-hidden />
      {txt}
    </div>
  );
}

export function AvisoErroSalvar() {
  const { modo, status, tentarDeNovo } = useConta();
  if (modo !== "nuvem" || status !== "erro") return null;
  return (
    <div role="alert" className="fixed inset-x-4 bottom-[84px] z-40 flex items-center gap-3 rounded-[10px] bg-red px-4 py-3 text-[14px] text-white md:inset-x-auto md:right-8 md:bottom-8 md:max-w-[380px] print:hidden">
      <CloudOff size={18} aria-hidden className="shrink-0" />
      <span className="flex-1">Não foi possível salvar a última alteração. Confira a internet.</span>
      <button type="button" onClick={tentarDeNovo} className="shrink-0 rounded-md bg-white/15 px-3 py-1.5 font-medium">
        Tentar de novo
      </button>
    </div>
  );
}

export function CartaoConta() {
  const { modo, usuario, perfil, sair } = useConta();
  if (modo !== "nuvem") return null;
  const quem = [perfil?.nome, perfil?.cargo].filter(Boolean).join(" · ");
  return (
    <Card className="flex flex-col gap-3">
      <CardHead title="Sua conta" sub={quem ? `${quem} · ${usuario ?? ""}` : (usuario ?? "")} />
      <Button variant="secondary" icon={LogOut} onClick={sair}>
        Sair
      </Button>
    </Card>
  );
}
