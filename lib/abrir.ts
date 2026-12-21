"use client";

// Abrir um item específico numa tela de lista (compra, fornecedor, material), vindo da
// busca geral. Funciona de dois jeitos:
// - chegando de outra tela: o endereço traz ?abrir=<id>;
// - já estando na tela: a busca dispara o evento "planned:abrir".

import { useEffect, useRef } from "react";

const EVENTO = "planned:abrir";

export function pedirAbrir(rota: string, id: string) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: { rota, id } }));
}

export function useAbrir(rota: string, abrir: (id: string) => void) {
  const ref = useRef(abrir);
  ref.current = abrir;
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("abrir");
    if (id) {
      ref.current(id);
      params.delete("abrir");
      const resto = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (resto ? `?${resto}` : ""));
    }
    const ouvir = (e: Event) => {
      const d = (e as CustomEvent<{ rota: string; id: string }>).detail;
      if (d?.rota === rota) ref.current(d.id);
    };
    window.addEventListener(EVENTO, ouvir);
    return () => window.removeEventListener(EVENTO, ouvir);
  }, [rota]);
}
