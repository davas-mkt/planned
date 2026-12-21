"use client";

// Telas de fora do app no modo nuvem: login, recuperar senha, nova senha,
// erro ao carregar e primeiro acesso. Todas usam a mesma moldura dividida:
// à esquerda a prancha com o desenho técnico (cor do menu), à direita o formulário.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/lib/nuvem";
import { chamarEquipe } from "@/lib/equipe";
import { configPadrao } from "@/lib/seed";
import { BotaoTema } from "./BotaoTema";

const CHAVE_EMAIL = "planned:ultimo-email";

/* ---------- Moldura ---------- */

function Moldura({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper md:flex-row">
      <Prancha />
      <div className="relative flex flex-1 items-start justify-center px-5 pt-14 pb-12 md:items-center md:px-10 md:py-12">
        <BotaoTema className="absolute top-3 right-3" />
        <div className="w-full max-w-[380px]">{children}</div>
      </div>
    </div>
  );
}

/** Lado escuro: marca, desenho do móvel e uma linha sobre o sistema. */
function Prancha() {
  return (
    <aside className="relative flex shrink-0 flex-col overflow-hidden bg-side text-side-text md:min-h-dvh md:border-r md:border-white/5 md:w-[46%] md:max-w-[640px]">
      <div className="relative z-10 px-6 pt-6 md:px-12 md:pt-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/vertical-claro.png" alt={configPadrao.nome} width={720} height={358} className="h-auto w-[108px] md:w-[150px]" />
      </div>

      <div className="relative flex flex-1 items-center justify-center px-6 py-4 md:px-12 md:py-8">
        <Desenho className="h-[150px] w-auto md:h-auto md:w-full md:max-w-[460px]" />
      </div>

      <p className="relative z-10 hidden px-12 pb-12 text-[15px] leading-relaxed text-side-muted md:block">
        Orçamentos, pedidos, produção e financeiro
        <br />
        da marcenaria num só lugar.
      </p>
    </aside>
  );
}

/** Vista frontal de um guarda-roupa planejado, no estilo de prancha de projeto. */
function Desenho({ className = "" }: { className?: string }) {
  const L = "#CFC7BB"; // traço
  const C = "#E08A5E"; // cotas (terracota clara, legível no fundo escuro)
  return (
    <svg viewBox="0 0 480 400" className={className} role="img" aria-label="Desenho técnico de um guarda-roupa planejado com as medidas">
      <defs>
        <pattern id="grade" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke={L} strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
      </defs>
      <radialGradient id="esfuma" cx="50%" cy="50%" r="55%">
        <stop offset="0.55" stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <mask id="grade-mascara">
        <rect width="480" height="400" fill="url(#esfuma)" />
      </mask>
      <rect width="480" height="400" fill="url(#grade)" mask="url(#grade-mascara)" />

      <g fill="none" stroke={L} strokeWidth="1.4" strokeLinecap="round" className="desenho-traco">
        {/* corpo */}
        <rect x="110" y="56" width="260" height="284" pathLength={1} />
        {/* maleiro e rodapé */}
        <line x1="110" y1="104" x2="370" y2="104" pathLength={1} />
        <line x1="110" y1="324" x2="370" y2="324" pathLength={1} />
        {/* divisões das portas */}
        <line x1="196.7" y1="56" x2="196.7" y2="324" pathLength={1} />
        <line x1="283.3" y1="56" x2="283.3" y2="324" pathLength={1} />
        <line x1="153.3" y1="56" x2="153.3" y2="104" pathLength={1} />
        <line x1="240" y1="56" x2="240" y2="104" pathLength={1} />
        <line x1="326.7" y1="56" x2="326.7" y2="104" pathLength={1} />
        {/* gaveteiro do meio */}
        <line x1="196.7" y1="252" x2="283.3" y2="252" pathLength={1} />
        <line x1="196.7" y1="288" x2="283.3" y2="288" pathLength={1} />
        {/* puxadores */}
        <line x1="188" y1="190" x2="188" y2="226" strokeWidth="2.2" pathLength={1} />
        <line x1="292" y1="190" x2="292" y2="226" strokeWidth="2.2" pathLength={1} />
        <line x1="226" y1="270" x2="254" y2="270" strokeWidth="2.2" pathLength={1} />
        <line x1="226" y1="306" x2="254" y2="306" strokeWidth="2.2" pathLength={1} />
        {/* cabideiro visto pela porta de vidro (tracejado) */}
        <line x1="205" y1="124" x2="275" y2="124" strokeDasharray="4 5" strokeOpacity="0.55" />
        <path d="M225 124v10l-12 22h24l-12-22M255 124v10l-12 22h24l-12-22" strokeOpacity="0.55" />
      </g>

      <g stroke={C} strokeWidth="1" fill={C} className="desenho-cota">
        {/* largura */}
        <line x1="110" y1="366" x2="370" y2="366" />
        <line x1="110" y1="358" x2="110" y2="374" />
        <line x1="370" y1="358" x2="370" y2="374" />
        <text x="240" y="388" textAnchor="middle" stroke="none" fontSize="13" fontFamily="inherit">
          2.600
        </text>
        {/* altura */}
        <line x1="78" y1="56" x2="78" y2="340" />
        <line x1="70" y1="56" x2="86" y2="56" />
        <line x1="70" y1="340" x2="86" y2="340" />
        <text x="62" y="198" textAnchor="middle" stroke="none" fontSize="13" fontFamily="inherit" transform="rotate(-90 62 198)">
          2.800
        </text>
        {/* profundidade do maleiro */}
        <line x1="394" y1="56" x2="394" y2="104" />
        <line x1="386" y1="56" x2="402" y2="56" />
        <line x1="386" y1="104" x2="402" y2="104" />
        <text x="410" y="84" stroke="none" fontSize="12" fontFamily="inherit">
          480
        </text>
      </g>
    </svg>
  );
}

/* ---------- Peças do formulário ---------- */

function Titulo({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div className="pb-6">
      <h1 className="text-[28px] leading-tight font-medium tracking-[-0.01em] text-ink">{titulo}</h1>
      {sub && <p className="pt-1.5 text-[15px] text-muted">{sub}</p>}
    </div>
  );
}

function Aviso({ tipo, children }: { tipo: "erro" | "ok"; children: ReactNode }) {
  const erro = tipo === "erro";
  const Icon = erro ? AlertCircle : CheckCircle2;
  return (
    <div role={erro ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-[14px] ${erro ? "bg-red-soft text-red" : "bg-green-soft text-green"}`}>
      <Icon size={18} strokeWidth={1.9} className="mt-px shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

function Campo({
  id,
  label,
  icon: Icon,
  acao,
  dica,
  sufixo,
  ...input
}: React.ComponentProps<"input"> & { id: string; label: string; icon: typeof Mail; acao?: ReactNode; dica?: ReactNode; sufixo?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-muted">
          {label}
        </label>
        {acao}
      </div>
      <div className="relative">
        <Icon size={17} strokeWidth={1.8} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
        <input
          id={id}
          {...input}
          className={`w-full rounded-lg border border-line bg-surface py-3 pr-11 pl-10 text-[16px] text-ink transition outline-none placeholder:text-subtle focus:border-ink focus:ring-4 focus:ring-ink/5 disabled:opacity-60 ${input.className ?? ""}`}
        />
        {sufixo && <div className="absolute inset-y-0 right-1 flex items-center">{sufixo}</div>}
      </div>
      {dica}
    </div>
  );
}

function CampoSenha(props: Omit<React.ComponentProps<typeof Campo>, "icon" | "type">) {
  const [ver, setVer] = useState(false);
  const [caps, setCaps] = useState(false);
  const checar = (e: React.KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  return (
    <Campo
      {...props}
      icon={Lock}
      type={ver ? "text" : "password"}
      onKeyUp={checar}
      onKeyDown={checar}
      dica={caps ? <span className="text-[13px] text-accent">Caps Lock está ligado.</span> : props.dica}
      sufixo={
        <button
          type="button"
          onClick={() => setVer((v) => !v)}
          aria-label={ver ? "Esconder senha" : "Mostrar senha"}
          aria-pressed={ver}
          className="grid size-10 place-items-center rounded-md text-subtle transition hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
        >
          {ver ? <EyeOff size={18} strokeWidth={1.8} aria-hidden /> : <Eye size={18} strokeWidth={1.8} aria-hidden />}
        </button>
      }
    />
  );
}

function BotaoPrincipal({ carregando, children, disabled, onClick, type = "submit" }: { carregando?: boolean; children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit" | "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || carregando}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-btn px-4 py-3.5 text-[16px] font-medium text-btn-text transition hover:opacity-90 focus-visible:ring-4 focus-visible:ring-accent/30 focus-visible:outline-none disabled:opacity-40"
    >
      {carregando && <Loader2 size={18} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

function BotaoSecundario({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-3.5 text-[16px] font-medium text-ink transition hover:bg-surface-muted"
    >
      {children}
    </button>
  );
}

function Link({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded text-[14px] font-medium text-accent underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none">
      {children}
    </button>
  );
}

function traduzir(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(msg)) return "Este e-mail ainda não foi confirmado.";
  if (/rate limit|too many/i.test(msg)) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (/should be at least|password.*(short|characters)/i.test(msg)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/same.*password|different from the old/i.test(msg)) return "A nova senha precisa ser diferente da anterior.";
  if (/fetch|network/i.test(msg)) return "Sem conexão com a internet.";
  return "Algo deu errado. Tente de novo.";
}

function lerEmail() {
  try {
    return localStorage.getItem(CHAVE_EMAIL) ?? "";
  } catch {
    return "";
  }
}
function salvarEmail(email: string) {
  try {
    localStorage.setItem(CHAVE_EMAIL, email);
  } catch {
    /* navegador sem armazenamento: segue sem lembrar */
  }
}

/* ---------- Login e recuperação ---------- */

export function Login({ onEntrou }: { onEntrou: () => void }) {
  const [modo, setModo] = useState<"entrar" | "recuperar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const refSenha = useRef<HTMLInputElement>(null);
  const refEmail = useRef<HTMLInputElement>(null);

  // Lembra o último e-mail usado neste aparelho e já põe o cursor no campo certo.
  useEffect(() => {
    const salvo = lerEmail();
    if (salvo) {
      setEmail(salvo);
      refSenha.current?.focus();
    } else refEmail.current?.focus();
  }, []);

  function trocar(m: typeof modo) {
    setModo(m);
    setErro("");
    setAviso("");
  }

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const limpo = email.trim().toLowerCase();
    const { error } = await supabase().auth.signInWithPassword({ email: limpo, password: senha });
    setEnviando(false);
    if (error) {
      setErro(traduzir(error.message));
      setSenha("");
      refSenha.current?.focus();
      return;
    }
    salvarEmail(limpo);
    onEntrou();
  }

  async function recuperar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin });
    setEnviando(false);
    if (error) setErro(traduzir(error.message));
    else setAviso("Se esse e-mail tiver acesso, chega em instantes um link para criar uma nova senha. Confira também o spam.");
  }

  if (modo === "recuperar")
    return (
      <Moldura>
        <form onSubmit={recuperar} className="flex flex-col gap-5" noValidate={false}>
          <Titulo titulo="Recuperar acesso" sub="Digite seu e-mail e enviamos um link para criar uma nova senha." />
          <Campo id="email" label="E-mail" icon={Mail} type="email" autoComplete="email" inputMode="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
          <BotaoPrincipal carregando={enviando} disabled={!email.trim()}>
            {enviando ? "Enviando…" : "Enviar link"}
          </BotaoPrincipal>
          <div className="flex justify-center">
            <Link onClick={() => trocar("entrar")}>
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeft size={15} aria-hidden /> Voltar para o login
              </span>
            </Link>
          </div>
        </form>
      </Moldura>
    );

  return (
    <Moldura>
      <form onSubmit={entrar} className="flex flex-col gap-5">
        <Titulo titulo="Boas-vindas" sub="Entre com o e-mail e a senha da sua conta." />
        <Campo
          ref={refEmail}
          id="email"
          label="E-mail"
          icon={Mail}
          type="email"
          autoComplete="username"
          inputMode="email"
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <CampoSenha
          ref={refSenha}
          id="senha"
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          acao={<Link onClick={() => trocar("recuperar")}>Esqueci minha senha</Link>}
        />
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <BotaoPrincipal carregando={enviando} disabled={!email.trim() || !senha}>
          {enviando ? "Entrando…" : "Entrar"}
        </BotaoPrincipal>
        <p className="text-center text-[13px] text-subtle">Não tem acesso? Peça ao responsável pela Planned.</p>
      </form>
    </Moldura>
  );
}

/** Aberta pelo link do e-mail de recuperação: a pessoa já está logada e só define a senha nova. */
export function NovaSenha({ onPronto }: { onPronto: () => void }) {
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const curta = senha.length > 0 && senha.length < 8;
  const diferente = conf.length > 0 && conf !== senha;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 8 || senha !== conf) return;
    setErro("");
    setEnviando(true);
    const { error } = await supabase().auth.updateUser({ password: senha });
    setEnviando(false);
    if (error) setErro(traduzir(error.message));
    else onPronto();
  }

  return (
    <Moldura>
      <form onSubmit={salvar} className="flex flex-col gap-5">
        <Titulo titulo="Criar nova senha" sub="Escolha uma senha com pelo menos 8 caracteres." />
        <CampoSenha
          id="nova"
          label="Nova senha"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          autoFocus
          dica={curta ? <span className="text-[13px] text-subtle">Faltam {8 - senha.length} caracteres.</span> : undefined}
        />
        <CampoSenha
          id="confirmar"
          label="Repita a nova senha"
          autoComplete="new-password"
          value={conf}
          onChange={(e) => setConf(e.target.value)}
          required
          dica={diferente ? <span className="text-[13px] text-red">As senhas não são iguais.</span> : undefined}
        />
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <BotaoPrincipal carregando={enviando} disabled={senha.length < 8 || senha !== conf}>
          {enviando ? "Salvando…" : "Salvar e entrar"}
        </BotaoPrincipal>
      </form>
    </Moldura>
  );
}

/* ---------- Convite ---------- */

/** Aberta pelo link que o administrador enviou: a pessoa cria o próprio acesso. */
export function AceitarConvite() {
  const [token] = useState(() => (typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("c") ?? "")));
  const [convite, setConvite] = useState<{ nome: string; cargo: string } | null>(null);
  const [invalido, setInvalido] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) {
      setInvalido("Este link de convite está incompleto. Peça um novo ao responsável.");
      return;
    }
    chamarEquipe<{ nome: string; cargo: string }>("ver-convite", { token })
      .then(setConvite)
      .catch((e: Error) => setInvalido(e.message));
  }, [token]);

  const curta = senha.length > 0 && senha.length < 8;
  const diferente = conf.length > 0 && conf !== senha;
  const pronto = email.trim() && senha.length >= 8 && senha === conf;

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (!pronto) return;
    setErro("");
    setEnviando(true);
    const limpo = email.trim().toLowerCase();
    try {
      await chamarEquipe("aceitar-convite", { token, email: limpo, senha });
      const { error } = await supabase().auth.signInWithPassword({ email: limpo, password: senha });
      if (error) throw new Error("Acesso criado. Entre com seu e-mail e senha.");
      salvarEmail(limpo);
      window.location.replace("/");
    } catch (e) {
      setErro((e as Error).message);
      setEnviando(false);
    }
  }

  if (invalido)
    return (
      <Moldura>
        <div className="flex flex-col gap-5">
          <Titulo titulo="Convite indisponível" sub={invalido} />
          <BotaoPrincipal type="button" onClick={() => window.location.replace("/")}>
            Ir para o login
          </BotaoPrincipal>
        </div>
      </Moldura>
    );

  if (!convite)
    return (
      <Moldura>
        <div className="flex items-center gap-3 text-[15px] text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden /> Abrindo convite…
        </div>
      </Moldura>
    );

  const primeiroNome = convite.nome.split(" ")[0];
  return (
    <Moldura>
      <form onSubmit={criar} className="flex flex-col gap-5">
        <Titulo titulo={primeiroNome ? `Olá, ${primeiroNome}!` : "Você foi convidado"} sub="Crie seu acesso ao sistema da Planned com seu e-mail e uma senha." />
        {(convite.nome || convite.cargo) && (
          <div className="rounded-lg border border-line bg-surface px-3.5 py-3 text-[15px]">
            <div className="font-medium text-ink">{convite.nome}</div>
            {convite.cargo && <div className="text-[13px] text-muted">{convite.cargo}</div>}
          </div>
        )}
        <Campo id="email" label="Seu e-mail" icon={Mail} type="email" autoComplete="username" inputMode="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <CampoSenha
          id="senha"
          label="Crie uma senha"
          autoComplete="new-password"
          placeholder="Pelo menos 8 caracteres"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          dica={curta ? <span className="text-[13px] text-subtle">Faltam {8 - senha.length} caracteres.</span> : undefined}
        />
        <CampoSenha
          id="confirmar"
          label="Repita a senha"
          autoComplete="new-password"
          value={conf}
          onChange={(e) => setConf(e.target.value)}
          required
          dica={diferente ? <span className="text-[13px] text-red">As senhas não são iguais.</span> : undefined}
        />
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <BotaoPrincipal carregando={enviando} disabled={!pronto}>
          {enviando ? "Criando acesso…" : "Criar acesso e entrar"}
        </BotaoPrincipal>
      </form>
    </Moldura>
  );
}

/* ---------- Estados ---------- */

export function ErroCarregar({ onTentar, onSair }: { onTentar: () => void; onSair: () => void }) {
  return (
    <Moldura>
      <div className="flex flex-col gap-5">
        <Titulo titulo="Não foi possível abrir os dados" sub="Confira a internet e tente de novo. Se continuar, avise o responsável pelo sistema." />
        <BotaoPrincipal type="button" onClick={onTentar}>
          Tentar de novo
        </BotaoPrincipal>
        <BotaoSecundario onClick={onSair}>Sair</BotaoSecundario>
      </div>
    </Moldura>
  );
}

export function SemAcesso({ email, onTentar, onSair }: { email: string; onTentar: () => void; onSair: () => void }) {
  return (
    <Moldura>
      <div className="flex flex-col gap-5">
        <Titulo titulo="Acesso ainda não liberado" sub="Seu login funcionou, mas este e-mail não está liberado (ou foi desativado) na equipe da Planned." />
        {email && (
          <div className="rounded-lg border border-line bg-surface px-3.5 py-3 text-[15px] text-ink">
            <span className="text-muted">Login: </span>
            {email}
          </div>
        )}
        <p className="text-[14px] text-muted">Peça ao responsável pelo sistema para liberar este e-mail. Depois, toque em “Tentar de novo”.</p>
        <BotaoPrincipal type="button" onClick={onTentar}>
          Tentar de novo
        </BotaoPrincipal>
        <BotaoSecundario onClick={onSair}>Sair</BotaoSecundario>
      </div>
    </Moldura>
  );
}

export function BancoVazio({ temLocal, onEscolher }: { temLocal: boolean; onEscolher: (usarLocal: boolean) => Promise<void> }) {
  const [enviando, setEnviando] = useState<null | "zero" | "local">(null);
  const escolher = async (usarLocal: boolean) => {
    setEnviando(usarLocal ? "local" : "zero");
    await onEscolher(usarLocal);
    setEnviando(null);
  };
  return (
    <Moldura>
      <div className="flex flex-col gap-5">
        <Titulo titulo="Primeiro acesso" sub="O banco ainda está vazio. Como você quer começar?" />
        <BotaoPrincipal type="button" carregando={enviando === "zero"} disabled={enviando !== null} onClick={() => escolher(false)}>
          {enviando === "zero" ? "Preparando…" : "Começar do zero"}
        </BotaoPrincipal>
        {temLocal && (
          <>
            <BotaoSecundario onClick={() => !enviando && escolher(true)}>{enviando === "local" ? "Enviando…" : "Enviar os dados deste aparelho"}</BotaoSecundario>
            <p className="text-[13px] text-subtle">Leva para o banco tudo o que foi cadastrado neste navegador no modo de teste, inclusive os dados de exemplo.</p>
          </>
        )}
      </div>
    </Moldura>
  );
}
