"use client";

// Busca geral: janela aberta com ⌘K / Ctrl+K, pelo botão "Buscar" do menu ou pela lupa no
// celular. Procura em clientes, orçamentos, pedidos, compras, fornecedores e materiais e
// oferece atalhos para os módulos. Só mostra o que a pessoa tem permissão para ver.

import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, FilePlus2, PackagePlus, Search, ShoppingCart, X, type LucideIcon } from "lucide-react";
import { useDBTalvez, useConta } from "@/lib/store";
import { buscar, type Resultado } from "@/lib/busca";
import { pedirAbrir } from "@/lib/abrir";
import { navGestao, navPrincipal, navRodape } from "@/lib/nav";
import { MODULOS, podeRota, vePagamentos, type Modulo } from "@/lib/permissoes";

const EVENTO = "planned:buscar";

/** Abre a busca de qualquer lugar (botões do menu e do celular). */
export function abrirBusca() {
  window.dispatchEvent(new Event(EVENTO));
}

const ehMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

type Item = { chave: string; titulo: string; sub?: string; icone?: LucideIcon; grupo: string; href: string; abrir?: string };

const ACOES: { titulo: string; href: string; icone: LucideIcon; modulo: Modulo; pagamentos?: boolean }[] = [
  { titulo: "Novo orçamento", href: "/orcamentos/novo", icone: FilePlus2, modulo: "orcamentos" },
  { titulo: "Novo pedido", href: "/pedidos/novo", icone: PackagePlus, modulo: "pedidos", pagamentos: true },
  { titulo: "Nova compra", href: "/compras/nova", icone: ShoppingCart, modulo: "compras" },
];

export function BuscaGeral() {
  const db = useDBTalvez();
  const { perfil } = useConta();
  const router = useRouter();
  const pathname = usePathname();
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState("");
  const consulta = useDeferredValue(texto);
  const [ativo, setAtivo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const idLista = useId();

  const fechar = useCallback(() => {
    setAberta(false);
    setTexto("");
    setAtivo(0);
  }, []);

  // Atalho de teclado e pedidos de abertura vindos dos botões.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAberta((a) => !a);
      }
    };
    const abrir = () => setAberta(true);
    window.addEventListener("keydown", tecla);
    window.addEventListener(EVENTO, abrir);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener(EVENTO, abrir);
    };
  }, []);

  useEffect(() => {
    if (!aberta) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = prev;
    };
  }, [aberta]);

  const pode = useCallback((m: Modulo) => podeRota(perfil, MODULOS.find((x) => x.chave === m)?.href ?? "/"), [perfil]);

  const itens: Item[] = useMemo(() => {
    if (!db) return [];
    if (consulta.trim()) {
      return buscar(db, consulta, pode).map((r: Resultado) => ({ chave: r.chave, titulo: r.titulo, sub: r.sub, grupo: r.grupo, href: r.href, abrir: r.abrir }));
    }
    // Sem texto: ações rápidas e atalhos para os módulos liberados.
    const acoes = ACOES.filter((a) => pode(a.modulo) && (!a.pagamentos || vePagamentos(perfil))).map((a) => ({ chave: a.href, titulo: a.titulo, icone: a.icone, grupo: "Ações rápidas", href: a.href }));
    const modulos = [...navPrincipal, ...navGestao, ...navRodape]
      .filter((n) => podeRota(perfil, n.href))
      .map((n) => ({ chave: `ir-${n.href}`, titulo: n.label, icone: n.icon, grupo: "Ir para", href: n.href }));
    return [...acoes, ...modulos];
  }, [db, consulta, pode, perfil]);

  useEffect(() => setAtivo(0), [consulta]);

  // Mantém o item ativo visível ao navegar com as setas.
  useEffect(() => {
    listaRef.current?.querySelector(`[data-indice="${ativo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ativo]);

  function escolher(item: Item) {
    fechar();
    if (item.abrir) {
      if (pathname === item.href) pedirAbrir(item.href, item.abrir);
      else router.push(`${item.href}?abrir=${encodeURIComponent(item.abrir)}`);
    } else router.push(item.href);
  }

  function teclado(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAtivo((i) => Math.min(i + 1, itens.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (itens[ativo]) escolher(itens[ativo]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      fechar();
    }
  }

  if (!aberta || !db || typeof document === "undefined") return null;

  let ultimoGrupo = "";
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 px-3 pt-[8vh] md:pt-[12vh] print:hidden" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div role="dialog" aria-modal="true" aria-label="Busca geral" className="flex max-h-[76vh] w-full max-w-[640px] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={19} strokeWidth={1.9} className="shrink-0 text-subtle" aria-hidden />
          <input
            ref={inputRef}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={teclado}
            role="combobox"
            aria-expanded="true"
            aria-controls={idLista}
            aria-activedescendant={itens[ativo] ? `${idLista}-${ativo}` : undefined}
            aria-autocomplete="list"
            placeholder="Buscar cliente, orçamento, pedido, material…"
            className="h-14 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-subtle"
            autoComplete="off"
            spellCheck={false}
          />
          {texto ? (
            <button type="button" onClick={() => (setTexto(""), inputRef.current?.focus())} aria-label="Limpar" className="grid size-8 place-items-center rounded-md text-subtle hover:text-ink">
              <X size={18} aria-hidden />
            </button>
          ) : (
            <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[11px] text-subtle md:block">Esc</kbd>
          )}
        </div>

        <div ref={listaRef} id={idLista} role="listbox" aria-label="Resultados" className="overflow-y-auto overscroll-contain py-2">
          {itens.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-[15px] text-ink">Nada encontrado para “{consulta.trim()}”.</p>
              <p className="pt-1 text-[13px] text-muted">Tente o nome do cliente, o número do orçamento ou parte do telefone.</p>
            </div>
          ) : (
            itens.map((item, i) => {
              const cabecalho = item.grupo !== ultimoGrupo;
              ultimoGrupo = item.grupo;
              const Icon = item.icone;
              const on = i === ativo;
              return (
                <div key={item.chave}>
                  {cabecalho && <div className="px-4 pt-2.5 pb-1 text-[12px] font-medium text-subtle">{item.grupo}</div>}
                  <div
                    id={`${idLista}-${i}`}
                    data-indice={i}
                    role="option"
                    aria-selected={on}
                    onMouseMove={() => ativo !== i && setAtivo(i)}
                    onClick={() => escolher(item)}
                    className={`mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${on ? "bg-surface-muted ring-1 ring-line" : ""}`}
                  >
                    {Icon && <Icon size={17} strokeWidth={1.8} className="shrink-0 text-muted" aria-hidden />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] text-ink">{item.titulo}</div>
                      {item.sub && <div className="truncate text-[13px] text-muted">{item.sub}</div>}
                    </div>
                    {on && (item.grupo === "Ir para" ? <ArrowRight size={16} className="shrink-0 text-subtle" aria-hidden /> : <CornerDownLeft size={15} className="hidden shrink-0 text-subtle md:block" aria-hidden />)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-[12px] text-subtle md:flex">
          <span>
            <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> navegar
          </span>
          <span>
            <kbd className="font-sans">Enter</kbd> abrir
          </span>
          <span className="flex-1 text-right">{ehMac() ? "⌘K" : "Ctrl+K"} abre a busca de qualquer tela</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Botão "Buscar" do menu lateral (computador). */
export function BotaoBuscaMenu() {
  const [atalho, setAtalho] = useState("");
  useEffect(() => setAtalho(ehMac() ? "⌘K" : "Ctrl K"), []);
  return (
    <button
      type="button"
      onClick={abrirBusca}
      className="flex w-full items-center gap-3 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-[14px] text-side-muted transition-colors hover:border-white/20 hover:text-side-text"
    >
      <Search size={16} strokeWidth={1.9} aria-hidden />
      <span className="flex-1 text-left">Buscar</span>
      {atalho && <kbd className="rounded border border-white/10 px-1.5 text-[11px] font-sans">{atalho}</kbd>}
    </button>
  );
}

/** Lupa do topo no celular. */
export function BotaoBuscaCelular({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={abrirBusca}
      aria-label="Buscar"
      className={`grid size-8 place-items-center rounded-full border border-line bg-surface text-muted shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:text-ink md:hidden print:hidden ${className}`}
    >
      <Search size={16} strokeWidth={2} aria-hidden />
    </button>
  );
}
