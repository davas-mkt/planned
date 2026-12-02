import { GripVertical, Upload } from "lucide-react";
import { Button, Card, CardHead, PageHeader, Pill } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { Tone } from "@/lib/data";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <input defaultValue={value} className="rounded-lg border border-line bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-ink md:rounded-md" />
    </label>
  );
}

function Toggle({ on, label }: { on: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`flex h-6 w-10 items-center rounded-full p-[3px] ${on ? "justify-end bg-green" : "justify-start bg-line"}`}
    >
      <span className="size-[18px] rounded-full bg-white" />
    </button>
  );
}

const etapas: [string, Tone][] = [
  ["Aguardando início", "gray"],
  ["Em produção", "accent"],
  ["Acabamento", "accent"],
  ["Pronto", "green"],
  ["Entregue", "green"],
];

export default function Configuracoes() {
  return (
    <>
      <PageHeader back title="Configurações" sub="Dados da marcenaria e preferências do sistema" actions={<Button icon={null}>Salvar alterações</Button>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Dados da marcenaria" sub="Aparecem no PDF do orçamento" />
            <div className="flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-lg bg-side text-2xl font-medium text-[#F4F1EC] md:size-16 md:text-3xl">P</div>
              <div className="flex-1">
                <div className="text-[15px] font-medium">Logo</div>
                <div className="hidden text-[13px] text-muted md:block">PNG ou JPG, fundo transparente de preferência</div>
              </div>
              <Button variant="secondary" icon={Upload}>Trocar</Button>
            </div>
            <Field label="Nome da marcenaria" value="Planned" />
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="WhatsApp" value="" />
              <Field label="E-mail" value="" />
            </div>
            <Field label="Endereço" value="" />
          </Card>

          <Card className="flex flex-col gap-3.5">
            <CardHead title="Orçamento em PDF" sub="Texto padrão no rodapé de todo orçamento" />
            <Field label="Validade padrão" value="15 dias" />
            <Field label="Condições de pagamento" value="50% de sinal na aprovação e 50% na entrega" />
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Aparência" sub="Modo claro, escuro ou igual ao do aparelho" />
            <ThemeToggle variant="page" showSystem />
          </Card>

          <Card>
            <CardHead title="Etapas dos pedidos" sub="Arraste para mudar a ordem" action="Adicionar etapa" />
            {etapas.map(([e, t]) => (
              <div key={e} className="flex items-center gap-3 border-t border-line py-3">
                <GripVertical size={18} className="text-subtle" aria-hidden />
                <div className="flex-1"><Pill tone={t}>{e}</Pill></div>
                <button type="button" className="text-sm font-medium text-muted">Editar</button>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead title="Formas de pagamento" />
            {[["Pix", true], ["Dinheiro", true], ["Cartão de crédito", true], ["Transferência", true], ["Boleto", false]].map(([m, on]) => (
              <div key={m as string} className="flex items-center border-t border-line py-3">
                <span className="flex-1 text-[15px]">{m}</span>
                <Toggle on={on as boolean} label={`Aceitar ${m}`} />
              </div>
            ))}
          </Card>

          <Card>
            <CardHead title="Usuários" sub="Quem pode acessar o sistema" action="Convidar" />
            <div className="flex items-center gap-3 border-t border-line pt-3">
              <div className="flex size-9 items-center justify-center rounded-full bg-gray-soft text-[15px] font-medium">P</div>
              <div className="flex-1">
                <div className="text-[15px] font-medium">Proprietário</div>
                <div className="text-[13px] text-muted">E-mail de acesso</div>
              </div>
              <Pill tone="gray">Administrador</Pill>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
