"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Plus, RotateCcw, Trash2, Upload, UserCog } from "lucide-react";
import { Button, Card, CardHead, Field, IconButton, Input, LinkButton, PageHeader, Pill, Textarea, Toggle } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Confirmar } from "@/components/forms";
import { useAcoes, useConta, useDB } from "@/lib/store";
import { apagarLogo, enviarLogo } from "@/lib/nuvem";
import { CartaoConta } from "@/components/Conta";
import { parseNum } from "@/lib/format";
import type { Config } from "@/lib/types";

/** Modo de teste: reduz a imagem para caber no armazenamento do navegador. */
function lerLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 256;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
      resolve(cv.toDataURL("image/png"));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default function Configuracoes() {
  const db = useDB();
  const acoes = useAcoes();
  const { modo, usuario, perfil } = useConta();
  const [f, setF] = useState<Config>(db.config);
  const [num, setNum] = useState({ validade: String(db.config.validadeDias), prazo: String(db.config.prazoDias), margem: String(db.config.margemPadrao), sinal: String(db.config.sinalPadrao) });
  const [salvo, setSalvo] = useState(false);
  const [novaEtapa, setNovaEtapa] = useState("");
  const [novaForma, setNovaForma] = useState("");
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [erroLogo, setErroLogo] = useState("");
  const [resetar, setResetar] = useState(false);
  // Nome original de cada etapa (null = nova), para renomear sem perder os pedidos.
  const [orig, setOrig] = useState<(string | null)[]>(db.config.etapas);
  const fileRef = useRef<HTMLInputElement>(null);

  const mudou = JSON.stringify(f) !== JSON.stringify(db.config) || JSON.stringify(orig) !== JSON.stringify(db.config.etapas) || num.validade !== String(db.config.validadeDias) || num.prazo !== String(db.config.prazoDias) || num.margem !== String(db.config.margemPadrao) || num.sinal !== String(db.config.sinalPadrao);
  const set = <K extends keyof Config>(k: K, v: Config[K]) => {
    setF({ ...f, [k]: v });
    setSalvo(false);
  };
  const emUso = (e: string) => db.pedidos.filter((p) => p.etapa === e).length;

  const salvar = () => {
    const renomear: Record<string, string> = {};
    orig.forEach((o, i) => {
      if (o) renomear[o] = f.etapas[i].trim() || o;
    });
    const etapas = f.etapas.map((e, i) => e.trim() || orig[i] || `Etapa ${i + 1}`);
    setOrig(etapas);
    acoes.salvarConfig({
      ...f,
      etapas,
      validadeDias: Math.max(1, parseNum(num.validade)),
      prazoDias: Math.max(1, parseNum(num.prazo)),
      margemPadrao: Math.min(95, Math.max(0, parseNum(num.margem))),
      sinalPadrao: Math.min(100, Math.max(0, parseNum(num.sinal))),
    }, renomear);
    // Logo trocada ou removida: apaga a antiga do armazenamento (a nova fica).
    if (modo === "nuvem" && db.config.logo && db.config.logo !== f.logo) apagarLogo(db.config.logo).catch(() => null);
    setSalvo(true);
  };

  const mover = (i: number, d: number) => {
    const xs = [...f.etapas];
    [xs[i], xs[i + d]] = [xs[i + d], xs[i]];
    const os = [...orig];
    [os[i], os[i + d]] = [os[i + d], os[i]];
    setOrig(os);
    set("etapas", xs);
  };

  return (
    <>
      <PageHeader
        back
        title="Configurações"
        sub="Dados da marcenaria e preferências do sistema"
        actions={
          <Button icon={salvo && !mudou ? Check : null} onClick={salvar} disabled={!mudou}>
            {salvo && !mudou ? "Salvo" : "Salvar alterações"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Dados da marcenaria" sub="Aparecem no PDF do orçamento" />
            <div className="flex items-center gap-4">
              {f.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.logo} alt="Logo" className="size-14 rounded-lg border border-line object-contain md:size-16" />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-lg bg-side text-2xl font-medium text-[#F4F1EC] md:size-16 md:text-3xl">{f.nome[0] ?? "P"}</div>
              )}
              <div className="flex-1">
                <div className="text-[15px] font-medium">Logo</div>
                <div className="hidden text-[13px] text-muted md:block">PNG, JPG ou WebP, fundo transparente de preferência</div>
                {erroLogo && <div className="text-[13px] text-red">{erroLogo}</div>}
                {f.logo && <LinkButton onClick={() => set("logo", undefined)}>Remover</LinkButton>}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setErroLogo("");
                  // Com banco: vai para o armazenamento do Supabase em boa resolução.
                  // Modo de teste: imagem pequena dentro das configurações, no navegador.
                  if (modo === "nuvem") {
                    setEnviandoLogo(true);
                    try {
                      set("logo", await enviarLogo(file));
                    } catch {
                      setErroLogo("Não foi possível enviar a logo. Use PNG, JPG ou WebP de até 3 MB.");
                    }
                    setEnviandoLogo(false);
                  } else set("logo", await lerLogo(file));
                }}
              />
              <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()} disabled={enviandoLogo}>
                {enviandoLogo ? "Enviando…" : "Trocar"}
              </Button>
            </div>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Nome da marcenaria">
                <Input value={f.nome} onChange={(e) => set("nome", e.target.value)} />
              </Field>
              <Field label="Frase abaixo do nome">
                <Input value={f.slogan} onChange={(e) => set("slogan", e.target.value)} />
              </Field>
              <Field label="WhatsApp">
                <Input value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} inputMode="tel" />
              </Field>
              <Field label="E-mail">
                <Input value={f.email} onChange={(e) => set("email", e.target.value)} type="email" />
              </Field>
            </div>
            <Field label="Endereço">
              <Input value={f.endereco} onChange={(e) => set("endereco", e.target.value)} />
            </Field>
          </Card>

          <Card className="flex flex-col gap-3.5">
            <CardHead title="Padrões do orçamento" sub="Preenchidos em todo orçamento novo" />
            <div className="grid grid-cols-2 gap-3.5">
              <Field label="Validade (dias)">
                <Input value={num.validade} onChange={(e) => setNum({ ...num, validade: e.target.value })} inputMode="numeric" />
              </Field>
              <Field label="Prazo de entrega (dias)">
                <Input value={num.prazo} onChange={(e) => setNum({ ...num, prazo: e.target.value })} inputMode="numeric" />
              </Field>
              <Field label="Margem desejada (%)">
                <Input value={num.margem} onChange={(e) => setNum({ ...num, margem: e.target.value })} inputMode="decimal" />
              </Field>
              <Field label="Sinal (%)">
                <Input value={num.sinal} onChange={(e) => setNum({ ...num, sinal: e.target.value })} inputMode="decimal" />
              </Field>
            </div>
            <Field label="Condições de pagamento">
              <Textarea value={f.condicoes} onChange={(e) => set("condicoes", e.target.value)} rows={2} />
            </Field>
          </Card>

          {modo === "local" ? (
            <Card className="flex flex-col gap-3">
              <CardHead title="Dados de exemplo" sub="Modo de teste: tudo fica salvo neste navegador" />
              <Button variant="danger" icon={RotateCcw} onClick={() => setResetar(true)}>
                Restaurar dados de exemplo
              </Button>
            </Card>
          ) : (
            <CartaoConta />
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <CardHead title="Aparência" sub="Modo claro, escuro ou igual ao do aparelho" />
            <ThemeToggle variant="page" showSystem />
          </Card>

          <Card>
            <CardHead title="Etapas dos pedidos" sub="A última etapa marca o pedido como entregue" />
            {f.etapas.map((e, i) => (
              <div key={i} className="flex items-center gap-2 border-t border-line py-2.5">
                <span className="w-5 text-center text-sm text-muted">{i + 1}</span>
                <Input
                  value={e}
                  onChange={(ev) => set("etapas", f.etapas.map((x, j) => (j === i ? ev.target.value : x)))}
                  aria-label={`Etapa ${i + 1}`}
                  className="flex-1 py-1.5!"
                />
                {orig[i] && emUso(orig[i]!) > 0 && <Pill tone="gray">{emUso(orig[i]!)}</Pill>}
                <div className="flex gap-1">
                  <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)} className="rounded p-1.5 text-muted hover:bg-surface-muted disabled:opacity-25">
                    <ArrowUp size={16} />
                  </button>
                  <button type="button" aria-label="Descer" disabled={i === f.etapas.length - 1} onClick={() => mover(i, 1)} className="rounded p-1.5 text-muted hover:bg-surface-muted disabled:opacity-25">
                    <ArrowDown size={16} />
                  </button>
                  <IconButton icon={Trash2} label="Remover etapa" onClick={() => {
                      if (f.etapas.length <= 2) return;
                      setOrig(orig.filter((_, j) => j !== i));
                      set("etapas", f.etapas.filter((_, j) => j !== i));
                    }} />
                </div>
              </div>
            ))}
            <form
              className="flex gap-2 border-t border-line pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                const n = novaEtapa.trim();
                if (!n || f.etapas.includes(n)) return;
                // Entra antes da etapa final (entregue).
                set("etapas", [...f.etapas.slice(0, -1), n, f.etapas[f.etapas.length - 1]]);
                setOrig([...orig.slice(0, -1), null, orig[orig.length - 1]]);
                setNovaEtapa("");
              }}
            >
              <Input value={novaEtapa} onChange={(e) => setNovaEtapa(e.target.value)} placeholder="Nova etapa, ex.: Montagem" />
              <Button variant="secondary" icon={Plus} type="submit" small className="shrink-0">
                Adicionar
              </Button>
            </form>
            <p className="pt-2 text-xs text-subtle">O número cinza é quantos pedidos estão na etapa. Pedidos numa etapa removida voltam para a primeira ao salvar.</p>
          </Card>

          <Card>
            <CardHead title="Formas de pagamento" />
            {f.formas.map((m, i) => (
              <div key={m.nome} className="flex items-center border-t border-line py-3">
                <span className="flex-1 text-[15px]">{m.nome}</span>
                <Toggle on={m.ativo} label={`Aceitar ${m.nome}`} onChange={(v) => set("formas", f.formas.map((x, j) => (j === i ? { ...x, ativo: v } : x)))} />
              </div>
            ))}
            <form
              className="flex gap-2 border-t border-line pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                const n = novaForma.trim();
                if (!n || f.formas.some((x) => x.nome === n)) return;
                set("formas", [...f.formas, { nome: n, ativo: true }]);
                setNovaForma("");
              }}
            >
              <Input value={novaForma} onChange={(e) => setNovaForma(e.target.value)} placeholder="Outra forma" />
              <Button variant="secondary" icon={Plus} type="submit" small className="shrink-0">
                Adicionar
              </Button>
            </form>
          </Card>

          <Card>
            <CardHead title="Equipe" sub="Quem acessa o sistema e o que cada pessoa pode ver" />
            <div className="flex items-center gap-3 border-t border-line pt-3">
              <div className="flex size-9 items-center justify-center rounded-full bg-gray-soft text-[15px] font-medium">{(perfil?.nome || f.nome)[0] ?? "P"}</div>
              <div className="flex-1">
                <div className="text-[15px] font-medium">{perfil?.nome || "Proprietário"}</div>
                <div className="text-[13px] text-muted">{[perfil?.cargo, usuario || f.email].filter(Boolean).join(" · ") || "E-mail de acesso"}</div>
              </div>
              <Pill tone="gray">{perfil?.papel === "admin" ? "Administrador" : "Colaborador"}</Pill>
            </div>
            {perfil?.papel === "admin" && (
              <div className="pt-3">
                <Button variant="secondary" icon={UserCog} href="/equipe">
                  {modo === "nuvem" ? "Gerenciar equipe" : "Ver equipe"}
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Confirmar open={resetar} onClose={() => setResetar(false)} title="Restaurar dados de exemplo?" botao="Restaurar" onConfirm={() => {
        acoes.resetar();
        setTimeout(() => window.location.reload(), 50);
      }}>
        Tudo o que você cadastrou neste navegador será apagado e os dados de exemplo voltam.
      </Confirmar>
    </>
  );
}
