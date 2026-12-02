import { ChevronRight, FileText, Mail, MessageCircle } from "lucide-react";
import { Button, Card, CardHead, PageHeader, SearchField } from "@/components/ui";

const guias = [
  ["Criar um orçamento", "Cliente, medidas, materiais e valor"],
  ["Enviar o orçamento pelo WhatsApp", "Gerar o PDF e mandar para o cliente"],
  ["Transformar orçamento em pedido", "Quando o cliente aprovar"],
  ["Atualizar a etapa de um pedido", "De aguardando início até entregue"],
  ["Registrar um pagamento", "Sinal, parcela ou pagamento final"],
  ["Marcar visita, medição ou instalação", "Aparece na agenda e no início"],
  ["Dar entrada em uma compra", "O estoque é atualizado na chegada"],
];

export default function Ajuda() {
  return (
    <>
      <PageHeader back title="Ajuda" sub="Guias curtos para as tarefas do dia a dia" />
      <SearchField placeholder="O que você quer fazer?" className="md:py-3" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_392px]">
        <Card>
          <CardHead title="Tarefas principais" />
          {guias.map(([t, d]) => (
            <a key={t} href="#" className="flex items-center gap-3.5 border-t border-line py-3.5">
              <FileText size={18} className="hidden text-muted md:block" aria-hidden />
              <div className="flex-1">
                <div className="text-[15px] font-medium">{t}</div>
                <div className="text-[13px] text-muted">{d}</div>
              </div>
              <ChevronRight size={18} className="text-subtle" aria-hidden />
            </a>
          ))}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Precisa de ajuda?" sub="Fale direto com quem desenvolveu o sistema" />
            <Button icon={MessageCircle} full>Chamar no WhatsApp</Button>
            <Button variant="secondary" icon={Mail} full>Enviar e-mail</Button>
            <p className="text-[13px] text-muted">Atendimento de segunda a sexta, 8h às 18h</p>
          </Card>
          <Card>
            <CardHead title="Novidades do sistema" />
            {[["01/12", "Relatório dentro de cada módulo"], ["18/11", "Orçamento em PDF com a logo da marcenaria"]].map(([d, t]) => (
              <div key={d} className="border-t border-line py-3">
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
