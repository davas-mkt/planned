"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Mail, MessageCircle } from "lucide-react";
import { Button, Card, CardHead, PageHeader, SearchField } from "@/components/ui";
import { bate } from "@/lib/regras";
import { linkWhatsApp } from "@/lib/format";

// Contato de quem dá suporte ao sistema. Preencher antes de entregar.
const SUPORTE = { whatsapp: "", email: "" };

const guias: { t: string; d: string; href: string; passos: string[] }[] = [
  {
    t: "Criar um orçamento",
    d: "Cliente, medidas, materiais e valor",
    href: "/orcamentos/novo",
    passos: [
      "Em Orçamentos, toque em “Novo orçamento”.",
      "Escolha o cliente digitando o nome. Se ele ainda não tiver cadastro, toque em “Adicionar”.",
      "Escreva o móvel e a descrição que o cliente vai ler.",
      "Lance os materiais: escolha do estoque que o custo já vem preenchido.",
      "Use o preço sugerido pela margem ou digite o seu. A margem aparece na hora.",
    ],
  },
  {
    t: "Enviar o orçamento pelo WhatsApp",
    d: "Gerar o PDF e mandar para o cliente",
    href: "/orcamentos",
    passos: ["Abra o orçamento e toque em “PDF”.", "Toque em “Imprimir / salvar PDF” e escolha “Salvar como PDF”.", "Toque em “Enviar pelo WhatsApp”: a mensagem já vai pronta. Anexe o PDF na conversa."],
  },
  {
    t: "Transformar orçamento em pedido",
    d: "Quando o cliente aprovar",
    href: "/orcamentos",
    passos: ["Abra o orçamento enviado.", "Toque em “Cliente aprovou”.", "Confira a data de entrega e como o cliente vai pagar (sinal, parcelas ou na entrega).", "O pedido é criado com as parcelas em Recebimentos."],
  },
  {
    t: "Atualizar a etapa de um pedido",
    d: "De aguardando início até entregue",
    href: "/pedidos",
    passos: ["Abra o pedido.", "Toque no botão de avançar ou direto na etapa, na faixa de etapas.", "Use “Avisar cliente” para mandar a novidade pelo WhatsApp."],
  },
  {
    t: "Registrar um pagamento",
    d: "Sinal, parcela ou pagamento final",
    href: "/recebimentos",
    passos: ["Em Recebimentos, toque em “Registrar” na parcela.", "Confira valor, data e forma.", "Se o cliente pagou só uma parte, o que falta vira uma nova parcela."],
  },
  {
    t: "Marcar visita, medição ou instalação",
    d: "Aparece na agenda e no início",
    href: "/agenda",
    passos: ["Na Agenda, toque no dia ou em “Novo compromisso”.", "Escolha o tipo, a hora e o cliente.", "Entregas de pedidos aparecem sozinhas na data prevista."],
  },
  {
    t: "Dar entrada em uma compra",
    d: "O estoque é atualizado na chegada",
    href: "/compras",
    passos: ["Em Compras, toque em “Nova compra” e lance os materiais.", "A compra entra como conta a pagar no Financeiro.", "Quando o material chegar, toque em “Confirmar chegada”: o estoque soma sozinho."],
  },
  {
    t: "Dar baixa de material usado",
    d: "Para saber o custo real de cada pedido",
    href: "/estoque",
    passos: ["No pedido, em “Material usado”, toque em “Registrar uso”.", "Ou, no Estoque, toque em “Movimentar” no material.", "Use “Contagem” para acertar o estoque depois de contar na oficina."],
  },
];

export default function Ajuda() {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const lista = guias.filter((g) => bate(busca, g.t, g.d, ...g.passos));
  return (
    <>
      <PageHeader back title="Ajuda" sub="Guias curtos para as tarefas do dia a dia" />
      <SearchField placeholder="O que você quer fazer?" value={busca} onChange={setBusca} className="md:py-3" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_392px]">
        <Card>
          <CardHead title="Tarefas principais" />
          {lista.length === 0 && <p className="border-t border-line py-4 text-sm text-muted">Nenhum guia encontrado.</p>}
          {lista.map((g) => {
            const on = aberto === g.t;
            return (
              <div key={g.t} className="border-t border-line">
                <button type="button" onClick={() => setAberto(on ? null : g.t)} aria-expanded={on} className="flex w-full items-center gap-3.5 py-3.5 text-left">
                  <div className="flex-1">
                    <div className="text-[15px] font-medium">{g.t}</div>
                    <div className="text-[13px] text-muted">{g.d}</div>
                  </div>
                  <ChevronDown size={18} className={`text-subtle transition-transform ${on ? "rotate-180" : ""}`} aria-hidden />
                </button>
                {on && (
                  <div className="pb-4">
                    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px]">
                      {g.passos.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ol>
                    <Link href={g.href} className="mt-3 inline-block text-sm font-medium text-accent">
                      Ir para a tela →
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Precisa de ajuda?" sub="Fale direto com quem desenvolveu o sistema" />
            <Button icon={MessageCircle} full href={SUPORTE.whatsapp ? linkWhatsApp(SUPORTE.whatsapp, "Olá! Preciso de ajuda com o sistema Planned.") : undefined} external disabled={!SUPORTE.whatsapp}>
              Chamar no WhatsApp
            </Button>
            <Button variant="secondary" icon={Mail} full href={SUPORTE.email ? `mailto:${SUPORTE.email}` : undefined} external disabled={!SUPORTE.email}>
              Enviar e-mail
            </Button>
            <p className="text-[13px] text-muted">Atendimento de segunda a sexta, 8h às 18h</p>
          </Card>
          <Card>
            <CardHead title="Novidades do sistema" />
            {[
              ["02/12", "Orçamento vira pedido com um clique, já com as parcelas"],
              ["02/12", "Relatório dentro de cada módulo"],
              ["02/12", "Orçamento em PDF com a logo da marcenaria"],
            ].map(([d, t]) => (
              <div key={t} className="border-t border-line py-3">
                <div className="text-[13px] text-muted">{d}</div>
                <div className="text-[15px] font-medium">{t}</div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
