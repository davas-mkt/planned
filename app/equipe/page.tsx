"use client";

// Equipe (só administradores): quem acessa o sistema, com cargo, papel e permissões.
// Duas formas de dar acesso: gerar um link de convite (a pessoa cria e-mail e senha)
// ou criar a conta na hora (o administrador define e-mail e senha).

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Check, Copy, KeyRound, Link2, MessageCircle, RefreshCw, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Button, Card, CardHead, Field, Input, MobileList, Modal, PageHeader, Pill, Table, Toggle, Two } from "@/components/ui";
import { Confirmar } from "@/components/forms";
import { useConta } from "@/lib/store";
import { linkWhatsApp } from "@/lib/format";
import { MODULOS, PRESETS, TODOS, type Modulo, type Papel } from "@/lib/permissoes";
import {
  atualizarMembro,
  cancelarConvite,
  chamarEquipe,
  criarConvite,
  gerarSenha,
  linkConvite,
  listarConvites,
  listarEquipe,
  type Convite,
  type Membro,
} from "@/lib/equipe";

const fmtData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function resumoAcesso(papel: Papel, permissoes: Modulo[]) {
  if (papel === "admin") return "Acesso total e gestão da equipe";
  if (permissoes.length === TODOS.length) return "Todos os módulos";
  if (permissoes.length === 0) return "Nenhum módulo";
  return MODULOS.filter((m) => permissoes.includes(m.chave))
    .map((m) => m.label)
    .join(", ");
}

/* ---------- Página ---------- */

export default function Equipe() {
  const { modo, usuario } = useConta();
  const [membros, setMembros] = useState<Membro[] | null>(null);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [erro, setErro] = useState("");
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<Membro | null>(null);
  const [cancelar, setCancelar] = useState<Convite | null>(null);

  const recarregar = useCallback(async () => {
    try {
      const [m, c] = await Promise.all([listarEquipe(), listarConvites()]);
      setMembros(m);
      setConvites(c);
      setErro("");
    } catch {
      setErro("Não foi possível carregar a equipe. Confira a internet.");
    }
  }, []);

  useEffect(() => {
    if (modo === "nuvem") recarregar();
  }, [modo, recarregar]);

  if (modo === "local")
    return (
      <>
        <PageHeader back title="Equipe" sub="Quem acessa o sistema e o que cada pessoa pode ver" />
        <Card>
          <p className="text-[15px] text-muted">A equipe funciona quando o sistema está ligado ao banco de dados. No modo de teste não há login.</p>
        </Card>
      </>
    );

  const lista = membros ?? [];
  const ativos = lista.filter((m) => m.ativo);
  const inativos = lista.filter((m) => !m.ativo);
  const ordenados = [...ativos, ...inativos];

  return (
    <>
      <PageHeader
        back
        title="Equipe"
        sub="Quem acessa o sistema e o que cada pessoa pode ver"
        actions={
          <Button icon={UserPlus} onClick={() => setNovo(true)}>
            Adicionar pessoa
          </Button>
        }
      />

      {erro && (
        <Card className="flex items-center gap-3">
          <p className="flex-1 text-[15px] text-red">{erro}</p>
          <Button variant="secondary" icon={RefreshCw} small onClick={recarregar}>
            Tentar de novo
          </Button>
        </Card>
      )}

      {convites.length > 0 && (
        <Card pad={false}>
          <div className="px-5 pt-5 md:px-6">
            <CardHead title="Convites aguardando" sub="Links enviados que ainda não foram usados. Valem por 7 dias." />
          </div>
          <ul className="flex flex-col">
            {convites.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 border-t border-line px-5 py-4 md:flex-row md:items-center md:px-6">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium">{c.nome || "Sem nome"}</div>
                  <div className="text-[13px] text-muted">
                    {[c.cargo, resumoAcesso(c.papel, c.permissoes)].filter(Boolean).join(" · ")} · vence {fmtData(c.expiraEm)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <BotaoCopiar texto={linkConvite(c.token)} rotulo="Copiar link" />
                  <Button variant="secondary" small icon={MessageCircle} href={linkWhatsApp("", textoConvite(c.nome, linkConvite(c.token)))} external>
                    WhatsApp
                  </Button>
                  <Button variant="danger" small icon={Trash2} onClick={() => setCancelar(c)}>
                    Cancelar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {membros === null && !erro ? (
        <p className="py-10 text-center text-sm text-muted">Carregando equipe…</p>
      ) : (
        <>
          <Table
            cols={[{ label: "Pessoa" }, { label: "Cargo", width: "160px" }, { label: "Acesso" }, { label: "Situação", width: "120px" }]}
            onRow={(i) => setEditando(ordenados[i])}
            empty="Ninguém na equipe ainda."
            rows={ordenados.map((m) => [
              <Two key="p" a={`${m.nome || "Sem nome"}${m.email === usuario ? " (você)" : ""}`} b={m.email} />,
              m.cargo || "—",
              <span key="a" className="flex items-center gap-1.5 text-[14px]">
                {m.papel === "admin" && <ShieldCheck size={15} className="shrink-0 text-accent" aria-hidden />}
                <span className="line-clamp-2">{resumoAcesso(m.papel, m.permissoes)}</span>
              </span>,
              <Pill key="s" tone={m.ativo ? "green" : "gray"}>
                {m.ativo ? "Ativo" : "Desativado"}
              </Pill>,
            ])}
          />
          <MobileList
            empty="Ninguém na equipe ainda."
            rows={ordenados.map((m) => ({
              onClick: () => setEditando(m),
              a: `${m.nome || "Sem nome"}${m.email === usuario ? " (você)" : ""}`,
              b: [m.cargo, m.email].filter(Boolean).join(" · "),
              extra: <div className="pt-1 text-[13px] text-subtle">{resumoAcesso(m.papel, m.permissoes)}</div>,
              right: (
                <Pill tone={m.ativo ? (m.papel === "admin" ? "accent" : "green") : "gray"}>{!m.ativo ? "Desativado" : m.papel === "admin" ? "Admin" : "Ativo"}</Pill>
              ),
            }))}
          />
        </>
      )}

      {novo && (
        <NovaPessoa
          criadoPor={usuario ?? ""}
          onClose={() => setNovo(false)}
          onFeito={recarregar}
        />
      )}
      {editando && <EditarPessoa membro={editando} souEu={editando.email === usuario} onClose={() => setEditando(null)} onFeito={recarregar} />}
      <Confirmar
        open={Boolean(cancelar)}
        onClose={() => setCancelar(null)}
        title="Cancelar convite?"
        botao="Cancelar convite"
        onConfirm={async () => {
          if (!cancelar) return;
          await cancelarConvite(cancelar.id).catch(() => null);
          recarregar();
        }}
      >
        O link enviado para {cancelar?.nome || "esta pessoa"} deixa de funcionar.
      </Confirmar>
    </>
  );
}

function textoConvite(nome: string, link: string) {
  const primeiro = nome.split(" ")[0];
  return `${primeiro ? `Olá, ${primeiro}! ` : ""}Este é o seu convite para acessar o sistema da Planned. Abra o link e crie seu acesso com seu e-mail e uma senha:\n${link}`;
}

/* ---------- Peças ---------- */

function BotaoCopiar({ texto, rotulo = "Copiar", principal = false }: { texto: string; rotulo?: string; principal?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <Button
      variant={principal ? "primary" : "secondary"}
      small={!principal}
      icon={ok ? Check : Copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setOk(true);
          setTimeout(() => setOk(false), 2000);
        } catch {
          window.prompt("Copie o texto:", texto);
        }
      }}
    >
      {ok ? "Copiado" : rotulo}
    </Button>
  );
}

function Opcao({ ativo, onClick, titulo, sub }: { ativo: boolean; onClick: () => void; titulo: string; sub: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`flex flex-1 flex-col gap-0.5 rounded-lg border px-3.5 py-3 text-left transition ${ativo ? "border-ink bg-surface ring-1 ring-ink" : "border-line bg-surface hover:bg-surface-muted"}`}
    >
      <span className="text-[15px] font-medium">{titulo}</span>
      <span className="text-[13px] text-muted">{sub}</span>
    </button>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="text-[13px] font-medium text-muted">{titulo}</div>
      {children}
    </div>
  );
}

/** Papel (admin ou colaborador) e, para colaborador, os módulos liberados. */
function Acesso({ papel, setPapel, permissoes, setPermissoes, travarPapel }: { papel: Papel; setPapel: (p: Papel) => void; permissoes: Modulo[]; setPermissoes: (m: Modulo[]) => void; travarPapel?: boolean }) {
  const alternar = (m: Modulo) => setPermissoes(permissoes.includes(m) ? permissoes.filter((x) => x !== m) : [...permissoes, m]);
  return (
    <>
      <Secao titulo="Tipo de acesso">
        <div className="flex flex-col gap-2 md:flex-row">
          <Opcao ativo={papel === "colaborador"} onClick={() => !travarPapel && setPapel("colaborador")} titulo="Colaborador" sub="Vê só os módulos que você marcar" />
          <Opcao ativo={papel === "admin"} onClick={() => !travarPapel && setPapel("admin")} titulo="Administrador" sub="Vê tudo e gerencia a equipe" />
        </div>
        {travarPapel && <p className="text-xs text-subtle">Você não pode mudar o seu próprio tipo de acesso.</p>}
      </Secao>
      {papel === "colaborador" && (
        <Secao titulo="O que esta pessoa pode ver">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.nome}
                type="button"
                onClick={() => setPermissoes(p.modulos)}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-surface-muted"
              >
                {p.nome}
              </button>
            ))}
            <button type="button" onClick={() => setPermissoes([])} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-muted hover:text-ink">
              Limpar
            </button>
          </div>
          <div className="grid gap-1.5 md:grid-cols-2">
            {MODULOS.map((m) => {
              const on = permissoes.includes(m.chave);
              return (
                <label key={m.chave} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition ${on ? "border-ink/30 bg-surface" : "border-line bg-surface-muted/60"}`}>
                  <input type="checkbox" checked={on} onChange={() => alternar(m.chave)} className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium">{m.label}</span>
                    <span className="block text-[12px] leading-snug text-muted">{m.dica}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {permissoes.length === 0 && <p className="text-[13px] text-accent">Marque pelo menos um módulo.</p>}
        </Secao>
      )}
    </>
  );
}

function CampoSenhaGerada({ senha, setSenha, label = "Senha" }: { senha: string; setSenha: (s: string) => void; label?: string }) {
  return (
    <Field label={label} hint="Pelo menos 8 caracteres. A pessoa pode trocar depois.">
      <div className="flex gap-2">
        <Input value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" spellCheck={false} className="font-mono" />
        <Button variant="secondary" icon={KeyRound} onClick={() => setSenha(gerarSenha())}>
          Gerar
        </Button>
      </div>
    </Field>
  );
}

/* ---------- Adicionar pessoa ---------- */

type Resultado = { tipo: "link"; link: string; nome: string } | { tipo: "conta"; email: string; senha: string; nome: string };

function NovaPessoa({ criadoPor, onClose, onFeito }: { criadoPor: string; onClose: () => void; onFeito: () => void }) {
  const [nome, setNome] = useState("");
  const [cargo, setCargo] = useState("");
  const [papel, setPapel] = useState<Papel>("colaborador");
  const [permissoes, setPermissoes] = useState<Modulo[]>(PRESETS[1].modulos);
  const [forma, setForma] = useState<"link" | "conta">("link");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState(() => gerarSenha());
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<Resultado | null>(null);

  const acessoOk = papel === "admin" || permissoes.length > 0;
  const contaOk = forma === "link" || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && senha.length >= 8);
  const podeSalvar = nome.trim() && acessoOk && contaOk;

  async function salvar() {
    if (!podeSalvar) return;
    setErro("");
    setEnviando(true);
    const perms = papel === "admin" ? TODOS : permissoes;
    try {
      if (forma === "link") {
        const token = await criarConvite({ nome: nome.trim(), cargo: cargo.trim(), papel, permissoes: perms, criadoPor });
        setFeito({ tipo: "link", link: linkConvite(token), nome: nome.trim() });
      } else {
        await chamarEquipe("criar-conta", { email: email.trim().toLowerCase(), senha, nome: nome.trim(), cargo: cargo.trim(), papel, permissoes: perms });
        setFeito({ tipo: "conta", email: email.trim().toLowerCase(), senha, nome: nome.trim() });
      }
      onFeito();
    } catch (e) {
      setErro((e as Error).message);
    }
    setEnviando(false);
  }

  if (feito) {
    const primeiro = feito.nome.split(" ")[0];
    const textoConta = feito.tipo === "conta" ? `Olá, ${primeiro}! Seu acesso ao sistema da Planned:\n${window.location.origin}\nE-mail: ${feito.email}\nSenha: ${feito.senha}` : "";
    return (
      <Modal
        open
        onClose={onClose}
        title={feito.tipo === "link" ? "Convite criado" : "Conta criada"}
        sub={feito.tipo === "link" ? `Envie este link para ${primeiro}. Ele vale por 7 dias e só pode ser usado uma vez.` : `${primeiro} já pode entrar com estes dados.`}
        footer={
          <Button variant="secondary" icon={null} onClick={onClose}>
            Concluir
          </Button>
        }
      >
        {feito.tipo === "link" ? (
          <>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-muted px-3 py-2.5">
              <Link2 size={16} className="shrink-0 text-muted" aria-hidden />
              <code className="min-w-0 flex-1 truncate text-[13px]">{feito.link}</code>
            </div>
            <div className="flex flex-col gap-2 md:flex-row">
              <BotaoCopiar texto={feito.link} rotulo="Copiar link" principal />
              <Button variant="secondary" icon={MessageCircle} href={linkWhatsApp("", textoConvite(feito.nome, feito.link))} external>
                Enviar pelo WhatsApp
              </Button>
            </div>
            <p className="text-[13px] text-muted">A pessoa abre o link, coloca o e-mail dela e cria a própria senha. Depois disso ela aparece na lista da equipe.</p>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface-muted px-3.5 py-3 text-[15px]">
              <div>
                <span className="text-muted">E-mail: </span>
                {feito.email}
              </div>
              <div>
                <span className="text-muted">Senha: </span>
                <code className="font-mono">{feito.senha}</code>
              </div>
            </div>
            <div className="flex flex-col gap-2 md:flex-row">
              <BotaoCopiar texto={textoConta} rotulo="Copiar dados de acesso" principal />
              <Button variant="secondary" icon={MessageCircle} href={linkWhatsApp("", textoConta)} external>
                Enviar pelo WhatsApp
              </Button>
            </div>
            <p className="text-[13px] text-muted">Por segurança, esta senha não aparece de novo depois que você fechar. Se perder, defina outra na ficha da pessoa.</p>
          </>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title="Adicionar pessoa"
      sub="Defina quem é e o que pode ver. Depois escolha como ela vai entrar."
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={forma === "link" ? Link2 : UserPlus} onClick={salvar} disabled={!podeSalvar || enviando}>
            {enviando ? "Salvando…" : forma === "link" ? "Gerar link de convite" : "Criar conta"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Nome">
          <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome e sobrenome" autoFocus />
        </Field>
        <Field label="Cargo">
          <Input value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Ex.: Montador, Vendedor, Projetista" />
        </Field>
      </div>

      <Acesso papel={papel} setPapel={setPapel} permissoes={permissoes} setPermissoes={setPermissoes} />

      <Secao titulo="Como a pessoa vai entrar">
        <div className="flex flex-col gap-2 md:flex-row">
          <Opcao ativo={forma === "link"} onClick={() => setForma("link")} titulo="Enviar link de convite" sub="Ela mesma coloca o e-mail e cria a senha" />
          <Opcao ativo={forma === "conta"} onClick={() => setForma("conta")} titulo="Criar a conta agora" sub="Você define o e-mail e a senha" />
        </div>
      </Secao>

      {forma === "conta" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="E-mail">
            <Input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemplo.com" autoComplete="off" />
          </Field>
          <CampoSenhaGerada senha={senha} setSenha={setSenha} />
        </div>
      )}

      {erro && <p className="rounded-lg bg-red-soft px-3.5 py-3 text-[14px] text-red">{erro}</p>}
    </Modal>
  );
}

/* ---------- Editar pessoa ---------- */

function EditarPessoa({ membro, souEu, onClose, onFeito }: { membro: Membro; souEu: boolean; onClose: () => void; onFeito: () => void }) {
  const [nome, setNome] = useState(membro.nome);
  const [cargo, setCargo] = useState(membro.cargo);
  const [papel, setPapel] = useState<Papel>(membro.papel);
  const [permissoes, setPermissoes] = useState<Modulo[]>(membro.papel === "admin" ? [] : membro.permissoes);
  const [ativo, setAtivo] = useState(membro.ativo);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [senha, setSenha] = useState(() => gerarSenha());
  const [senhaOk, setSenhaOk] = useState("");

  const acessoOk = papel === "admin" || permissoes.length > 0;

  async function salvar() {
    if (!nome.trim() || !acessoOk) return;
    setErro("");
    setEnviando(true);
    try {
      await atualizarMembro(membro.email, { nome: nome.trim(), cargo: cargo.trim(), papel, permissoes: papel === "admin" ? TODOS : permissoes, ativo });
      onFeito();
      onClose();
    } catch (e) {
      setErro((e as Error).message);
      setEnviando(false);
    }
  }

  async function salvarSenha() {
    setErro("");
    setSenhaOk("");
    try {
      await chamarEquipe("alterar-senha", { email: membro.email, senha });
      setSenhaOk(senha);
      setTrocandoSenha(false);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={membro.nome || membro.email}
      sub={membro.email}
      footer={
        <>
          <Button variant="secondary" icon={null} onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={null} onClick={salvar} disabled={!nome.trim() || !acessoOk || enviando}>
            {enviando ? "Salvando…" : "Salvar"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Nome">
          <Input value={nome} onChange={(e) => setNome(e.target.value)} />
        </Field>
        <Field label="Cargo">
          <Input value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Ex.: Montador, Vendedor, Projetista" />
        </Field>
      </div>

      <Acesso papel={papel} setPapel={setPapel} permissoes={permissoes} setPermissoes={setPermissoes} travarPapel={souEu} />

      <Secao titulo="Senha">
        {senhaOk ? (
          <div className="flex flex-col gap-2 rounded-lg bg-green-soft px-3.5 py-3 text-[14px] text-green">
            <span>
              Senha alterada. Nova senha: <code className="font-mono">{senhaOk}</code>
            </span>
            <div>
              <BotaoCopiar texto={`Sua nova senha do sistema da Planned: ${senhaOk}`} rotulo="Copiar" />
            </div>
          </div>
        ) : trocandoSenha ? (
          <div className="flex flex-col gap-2.5">
            <CampoSenhaGerada senha={senha} setSenha={setSenha} label="Nova senha" />
            <div className="flex gap-2">
              <Button small icon={null} onClick={salvarSenha} disabled={senha.length < 8}>
                Salvar nova senha
              </Button>
              <Button small variant="secondary" icon={null} onClick={() => setTrocandoSenha(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button small variant="secondary" icon={KeyRound} onClick={() => setTrocandoSenha(true)}>
              Definir nova senha
            </Button>
          </div>
        )}
      </Secao>

      <div className="flex items-center gap-3 rounded-lg border border-line px-3.5 py-3">
        <div className="flex-1">
          <div className="text-[15px] font-medium">Acesso ativo</div>
          <div className="text-[13px] text-muted">{souEu ? "Você não pode desativar o seu próprio acesso." : "Desligado, a pessoa não entra mais no sistema."}</div>
        </div>
        <Toggle on={ativo} label="Acesso ativo" onChange={(v) => !souEu && setAtivo(v)} />
      </div>

      {erro && <p className="rounded-lg bg-red-soft px-3.5 py-3 text-[14px] text-red">{erro}</p>}
    </Modal>
  );
}
