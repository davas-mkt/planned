"use client";

import { useParams } from "next/navigation";
import { MessageCircle, Printer } from "lucide-react";
import { Button, PageHeader } from "@/components/ui";
import { NaoEncontrado } from "@/components/NaoEncontrado";
import { useAcoes, useDB } from "@/lib/store";
import { addDias, brl, fmtDataCompleta, hoje, linkWhatsApp } from "@/lib/format";
import { numeroFmt } from "@/lib/regras";
import { textoWhatsAppOrcamento } from "@/lib/textos";

// O PDF sai pela impressão do navegador ("Salvar como PDF").
// Sem biblioteca extra e com o mesmo visual no celular e no computador.
export default function OrcamentoPdf() {
  const { id } = useParams<{ id: string }>();
  const db = useDB();
  const acoes = useAcoes();
  const o = db.orcamentos.find((x) => x.id === id);
  if (!o) return <NaoEncontrado oque="Orçamento" voltar="/orcamentos" />;
  const c = db.clientes.find((x) => x.id === o.clienteId);
  const cfg = db.config;
  const emitido = o.enviadoEm ?? hoje();
  const validade = addDias(emitido, o.validadeDias);

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          back
          backHref={`/orcamentos/${o.id}`}
          backLabel={`Orçamento ${numeroFmt(o.numero)}`}
          title="PDF do orçamento"
          sub="Use “Salvar como PDF” na janela de impressão para gerar o arquivo."
          actions={
            <>
              {c && (
                <Button variant="secondary" icon={MessageCircle} href={linkWhatsApp(c.telefone, textoWhatsAppOrcamento(o, c, cfg))} external onClick={() => acoes.marcarEnviado(o.id)}>
                  Enviar pelo WhatsApp
                </Button>
              )}
              <Button icon={Printer} onClick={() => window.print()}>
                Imprimir / salvar PDF
              </Button>
            </>
          }
        />
      </div>

      <article className="mx-auto w-full max-w-[794px] rounded-[10px] border border-line bg-white p-5 text-[#1c1a17] shadow-sm md:p-14 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start gap-5 border-b border-[#dcd5ca] pb-6">
          {cfg.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cfg.logo} alt="" className="h-16 w-auto max-w-[180px] object-contain" />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-lg bg-[#1f1b17] text-3xl font-medium text-[#F4F1EC]">{cfg.nome[0]}</div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-2xl font-medium tracking-[-0.01em]">{cfg.nome}</div>
            <div className="text-sm text-[#6b645b]">{cfg.slogan}</div>
            <div className="pt-1 text-[13px] text-[#6b645b]">{[cfg.whatsapp, cfg.email, cfg.endereco].filter(Boolean).join(" · ")}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium tracking-[0.08em] text-[#6b645b] uppercase">Orçamento</div>
            <div className="text-2xl font-medium">Nº {numeroFmt(o.numero)}</div>
            <div className="text-[13px] text-[#6b645b]">{fmtDataCompleta(emitido)}</div>
          </div>
        </header>

        <section className="grid gap-1 border-b border-[#dcd5ca] py-5 text-[15px]">
          <div className="text-[11px] font-medium tracking-[0.08em] text-[#6b645b] uppercase">Cliente</div>
          <div className="text-lg font-medium">{c?.nome ?? "—"}</div>
          <div className="text-[#6b645b]">{[c?.telefone, c?.endereco, c?.bairro].filter(Boolean).join(" · ")}</div>
        </section>

        <section className="py-6">
          <h1 className="text-[26px] font-medium tracking-[-0.01em]">{o.titulo}</h1>
          {o.descricao && <p className="pt-3 text-[15px] leading-relaxed whitespace-pre-line">{o.descricao}</p>}
        </section>

        <section className="flex items-center rounded-lg bg-[#f4f1ec] px-5 py-4">
          <span className="flex-1 text-[15px] font-medium">Valor total</span>
          <span className="text-[22px] font-medium tracking-[-0.01em] md:text-[28px]">{brl(o.valor)}</span>
        </section>

        <section className="grid gap-4 py-6 text-[15px] md:grid-cols-3 print:grid-cols-3">
          <div>
            <div className="text-[11px] font-medium tracking-[0.08em] text-[#6b645b] uppercase">Prazo de entrega</div>
            <div className="pt-1">{o.prazoDias} dias após a aprovação</div>
          </div>
          <div>
            <div className="text-[11px] font-medium tracking-[0.08em] text-[#6b645b] uppercase">Pagamento</div>
            <div className="pt-1">{o.condicoes}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium tracking-[0.08em] text-[#6b645b] uppercase">Validade</div>
            <div className="pt-1">Até {fmtDataCompleta(validade)}</div>
          </div>
        </section>

        <footer className="grid gap-10 border-t border-[#dcd5ca] pt-14 text-center text-[13px] text-[#6b645b] md:grid-cols-2 print:grid-cols-2">
          <div>
            <div className="mx-auto w-56 border-t border-[#1c1a17]" />
            <div className="pt-1.5">{cfg.nome}</div>
          </div>
          <div>
            <div className="mx-auto w-56 border-t border-[#1c1a17]" />
            <div className="pt-1.5">{c?.nome ?? "Cliente"} · de acordo</div>
          </div>
        </footer>
      </article>
    </>
  );
}
