// Equipe e convites no Supabase. Leitura e edição direta usam as regras do banco
// (só admin vê a equipe toda e os convites); criar login e trocar senha passam pela
// função "equipe" no servidor, que tem a chave de serviço.

import { supabase } from "./nuvem";
import type { Modulo, Papel, Perfil } from "./permissoes";

export type Membro = Perfil & { id: string; ativo: boolean; criadoEm: string };
export type Convite = { id: string; token: string; nome: string; cargo: string; papel: Papel; permissoes: Modulo[]; criadoEm: string; expiraEm: string };

type LinhaEquipe = { id: string; email: string; nome: string; cargo: string; papel: Papel; permissoes: Modulo[]; ativo: boolean; user_id: string | null; criado_em: string };

/** Perfil de quem está logado (null se não estiver na equipe ou estiver desativado). */
export async function carregarPerfil(email: string): Promise<Perfil | null> {
  const { data, error } = await supabase().from("equipe").select("email, nome, cargo, papel, permissoes, ativo").eq("email", email.toLowerCase()).maybeSingle();
  if (error) throw error;
  if (!data || !data.ativo) return null;
  return { email: data.email, nome: data.nome, cargo: data.cargo, papel: data.papel, permissoes: data.permissoes ?? [] };
}

export async function listarEquipe(): Promise<Membro[]> {
  const { data, error } = await supabase().from("equipe").select("*").order("criado_em");
  if (error) throw error;
  return (data as LinhaEquipe[]).map((l) => ({
    id: l.id,
    email: l.email,
    nome: l.nome,
    cargo: l.cargo,
    papel: l.papel,
    permissoes: l.permissoes ?? [],
    ativo: l.ativo,
    criadoEm: l.criado_em,
  }));
}

export async function listarConvites(): Promise<Convite[]> {
  const { data, error } = await supabase()
    .from("convites")
    .select("*")
    .is("usado_em", null)
    .gt("expira_em", new Date().toISOString())
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return data.map((c) => ({ id: c.id, token: c.token, nome: c.nome, cargo: c.cargo, papel: c.papel, permissoes: c.permissoes ?? [], criadoEm: c.criado_em, expiraEm: c.expira_em }));
}

function tokenNovo() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export function linkConvite(token: string) {
  return `${window.location.origin}/convite?c=${token}`;
}

export async function criarConvite(dados: { nome: string; cargo: string; papel: Papel; permissoes: Modulo[]; criadoPor: string }) {
  const token = tokenNovo();
  const { error } = await supabase()
    .from("convites")
    .insert({ token, nome: dados.nome, cargo: dados.cargo, papel: dados.papel, permissoes: dados.permissoes, criado_por: dados.criadoPor });
  if (error) throw new Error(traduzirErro(error));
  return token;
}

export async function cancelarConvite(id: string) {
  const { error } = await supabase().from("convites").delete().eq("id", id);
  if (error) throw new Error(traduzirErro(error));
}

export async function atualizarMembro(email: string, dados: Partial<Pick<Membro, "nome" | "cargo" | "papel" | "permissoes" | "ativo">>) {
  const { error } = await supabase().from("equipe").update(dados).eq("email", email);
  if (error) throw new Error(traduzirErro(error));
}

function traduzirErro(e: { message?: string }) {
  const m = e.message ?? "";
  if (/administrador ativo/i.test(m)) return "É preciso ter pelo menos um administrador ativo.";
  if (/row-level security|permission/i.test(m)) return "Só administradores podem fazer isso.";
  if (/fetch|network/i.test(m)) return "Sem conexão com a internet.";
  return "Não foi possível salvar. Tente de novo.";
}

/** Chama a função "equipe" no servidor. Lança Error com a mensagem em português. */
export async function chamarEquipe<T = { ok: true }>(acao: string, dados: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().functions.invoke("equipe", { body: { acao, ...dados } });
  if (error) {
    let msg = "Não foi possível falar com o servidor. Tente de novo.";
    const resp = (error as { context?: Response }).context;
    if (resp && typeof resp.json === "function") {
      try {
        const corpo = await resp.json();
        if (corpo?.erro) msg = corpo.erro;
      } catch {
        /* resposta sem JSON */
      }
    }
    throw new Error(msg);
  }
  return data as T;
}

/** Senha forte e fácil de ditar: 3 blocos de letras e números. */
export function gerarSenha() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  const s = Array.from(b, (x) => chars[x % chars.length]).join("");
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}
