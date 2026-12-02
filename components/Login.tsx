"use client";

// Telas de fora do app no modo nuvem: login, erro ao carregar e primeiro acesso.

import { useState, type ReactNode } from "react";
import { supabase } from "@/lib/nuvem";
import { configPadrao } from "@/lib/seed";
import { Button, Field, Input } from "./ui";

function Moldura({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-[380px]">
        <div className="pb-6 text-center">
          <div className="text-[30px] font-medium tracking-[-0.01em]">{configPadrao.nome}</div>
          <div className="text-[14px] text-muted">{configPadrao.slogan}</div>
        </div>
        <section className="flex flex-col gap-4 rounded-[10px] border border-line bg-surface p-5 md:p-6">{children}</section>
      </div>
    </div>
  );
}

function traduzir(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(msg)) return "Este e-mail ainda não foi confirmado.";
  if (/fetch|network/i.test(msg)) return "Sem conexão com a internet.";
  return "Não foi possível entrar. Tente de novo.";
}

export function Login({ onEntrou }: { onEntrou: () => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) setErro(traduzir(error.message));
    else onEntrou();
  }

  async function esqueci() {
    setErro("");
    if (!email.trim()) {
      setErro("Digite seu e-mail acima para receber o link.");
      return;
    }
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    if (error) setErro(traduzir(error.message));
    else setAviso("Enviamos um link para criar uma nova senha no seu e-mail.");
  }

  return (
    <Moldura>
      <form onSubmit={entrar} className="flex flex-col gap-4">
        <h1 className="text-lg font-medium">Entrar</h1>
        <Field label="E-mail">
          <Input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Senha">
          <Input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </Field>
        {erro && <p className="text-[14px] text-red">{erro}</p>}
        {aviso && <p className="text-[14px] text-green">{aviso}</p>}
        <Button icon={null} type="submit" full disabled={enviando || !email || !senha}>
          {enviando ? "Entrando…" : "Entrar"}
        </Button>
        <button type="button" onClick={esqueci} className="text-[14px] font-medium text-accent">
          Esqueci minha senha
        </button>
      </form>
    </Moldura>
  );
}

export function ErroCarregar({ onTentar, onSair }: { onTentar: () => void; onSair: () => void }) {
  return (
    <Moldura>
      <h1 className="text-lg font-medium">Não foi possível abrir os dados</h1>
      <p className="text-[15px] text-muted">Confira a internet e tente de novo. Se continuar, o banco pode estar sem as tabelas (rode o supabase/schema.sql).</p>
      <Button icon={null} full onClick={onTentar}>
        Tentar de novo
      </Button>
      <Button icon={null} variant="secondary" full onClick={onSair}>
        Sair
      </Button>
    </Moldura>
  );
}

export function BancoVazio({ temLocal, onEscolher }: { temLocal: boolean; onEscolher: (usarLocal: boolean) => void }) {
  return (
    <Moldura>
      <h1 className="text-lg font-medium">Primeiro acesso</h1>
      <p className="text-[15px] text-muted">O banco ainda está vazio. Como você quer começar?</p>
      <Button icon={null} full onClick={() => onEscolher(false)}>
        Começar do zero
      </Button>
      {temLocal && (
        <>
          <Button icon={null} variant="secondary" full onClick={() => onEscolher(true)}>
            Enviar os dados deste aparelho
          </Button>
          <p className="text-xs text-subtle">Leva para o banco tudo o que foi cadastrado neste navegador no modo de teste, inclusive os dados de exemplo.</p>
        </>
      )}
    </Moldura>
  );
}
