// Função "equipe" (Supabase Edge Function): o que precisa da chave de serviço e por isso
// não pode rodar no navegador.
//
// Ações (POST { acao, ... }):
//   ver-convite     { token }                                   público
//   aceitar-convite { token, email, senha }                     público
//   criar-conta     { email, senha, nome, cargo, papel, permissoes }  só admin
//   alterar-senha   { email, senha }                            só admin
//
// Publicar: Supabase > Edge Functions, nome "equipe", com "Verify JWT" desligado
// (a função confere o login sozinha nas ações de admin).

import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const segredo = (() => {
  try {
    const chaves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (chaves.default) return chaves.default as string;
  } catch {
    /* segue para a chave antiga */
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
})();
const publica = (() => {
  try {
    const chaves = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    if (chaves.default) return chaves.default as string;
  } catch {
    /* segue para a chave antiga */
  }
  return Deno.env.get("SUPABASE_ANON_KEY")!;
})();

const admin = createClient(URL, segredo, { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODULOS = ["inicio", "orcamentos", "pedidos", "compras", "clientes", "recebimentos", "agenda", "financeiro", "estoque", "relatorios", "configuracoes"];

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}
const erro = (mensagem: string, status = 400) => resposta({ erro: mensagem }, status);

const limpaEmail = (e: unknown) => String(e ?? "").trim().toLowerCase();
const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const limpaPermissoes = (p: unknown) => (Array.isArray(p) ? p.filter((x) => MODULOS.includes(String(x))).map(String) : []);
const limpaPapel = (p: unknown) => (p === "admin" ? "admin" : "colaborador");

async function acharUsuario(email: string) {
  for (let pagina = 1; pagina < 50; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => (x.email ?? "").toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

/** Quem chamou, se for admin ativo. */
async function adminQueChamou(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await admin.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: linha } = await admin.from("equipe").select("email").eq("email", email).eq("papel", "admin").eq("ativo", true).maybeSingle();
  return linha ? email : null;
}

async function convitePorToken(token: string) {
  if (!token) return { erro: "Convite inválido." };
  const { data } = await admin.from("convites").select("*").eq("token", token).maybeSingle();
  if (!data) return { erro: "Convite não encontrado. Peça um novo link ao responsável." };
  if (data.usado_em) return { erro: "Este convite já foi usado. Se a conta é sua, entre com seu e-mail e senha." };
  if (new Date(data.expira_em) < new Date()) return { erro: "Este convite venceu. Peça um novo link ao responsável." };
  return { convite: data };
}

/** Cria o login (ou reaproveita um existente se a senha conferir) e põe na equipe. */
async function criarAcesso(
  email: string,
  senha: string,
  dados: { nome: string; cargo: string; papel: string; permissoes: string[] },
  exigirSenhaSeExistir: boolean,
) {
  const { data: naEquipe } = await admin.from("equipe").select("email, ativo").eq("email", email).maybeSingle();
  if (naEquipe?.ativo) return { erro: "Este e-mail já tem acesso ao sistema." };

  let userId: string | null = null;
  let criouAgora = false;
  const criado = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome: dados.nome } });
  if (criado.error) {
    const jaExiste = /already|registered|exists/i.test(criado.error.message);
    if (!jaExiste) return { erro: traduzir(criado.error.message) };
    const existente = await acharUsuario(email);
    if (!existente) return { erro: "Não foi possível criar a conta. Tente de novo." };
    if (exigirSenhaSeExistir) {
      // Conta antiga com este e-mail: só aceita se a pessoa provar que é dona dela.
      const teste = createClient(URL, publica, { auth: { persistSession: false } });
      const { error } = await teste.auth.signInWithPassword({ email, password: senha });
      if (error) return { erro: "Já existe uma conta com este e-mail. Use a senha dela, ou peça ao responsável para criar o acesso." };
    } else {
      await admin.auth.admin.updateUserById(existente.id, { password: senha, email_confirm: true });
    }
    userId = existente.id;
  } else {
    userId = criado.data.user.id;
    criouAgora = true;
  }

  const linha = { email, nome: dados.nome, cargo: dados.cargo, papel: dados.papel, permissoes: dados.permissoes, ativo: true, user_id: userId };
  const { error } = naEquipe ? await admin.from("equipe").update(linha).eq("email", email) : await admin.from("equipe").insert(linha);
  if (error) {
    if (criouAgora && userId) await admin.auth.admin.deleteUser(userId);
    return { erro: "Não foi possível salvar na equipe. Tente de novo." };
  }
  return { ok: true };
}

function traduzir(msg: string) {
  if (/password.*(short|least|characters)|weak/i.test(msg)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/invalid.*email/i.test(msg)) return "E-mail inválido.";
  return "Algo deu errado. Tente de novo.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return erro("Método não permitido.", 405);

  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
  } catch {
    return erro("Pedido inválido.");
  }
  const acao = String(corpo.acao ?? "");

  try {
    if (acao === "ver-convite") {
      const r = await convitePorToken(String(corpo.token ?? ""));
      if (r.erro) return erro(r.erro, 404);
      const c = r.convite!;
      return resposta({ nome: c.nome, cargo: c.cargo });
    }

    if (acao === "aceitar-convite") {
      const r = await convitePorToken(String(corpo.token ?? ""));
      if (r.erro) return erro(r.erro, 404);
      const email = limpaEmail(corpo.email);
      const senha = String(corpo.senha ?? "");
      if (!emailValido(email)) return erro("E-mail inválido.");
      if (senha.length < 8) return erro("A senha precisa ter pelo menos 8 caracteres.");
      const c = r.convite!;
      // Marca como usado antes, para o mesmo link não valer duas vezes ao mesmo tempo.
      const { data: marcado } = await admin.from("convites").update({ usado_em: new Date().toISOString(), usado_por: email }).eq("id", c.id).is("usado_em", null).select("id");
      if (!marcado?.length) return erro("Este convite já foi usado.", 409);
      const feito = await criarAcesso(email, senha, { nome: c.nome, cargo: c.cargo, papel: limpaPapel(c.papel), permissoes: limpaPermissoes(c.permissoes) }, true);
      if (feito.erro) {
        await admin.from("convites").update({ usado_em: null, usado_por: null }).eq("id", c.id);
        return erro(feito.erro, 409);
      }
      return resposta({ ok: true });
    }

    if (acao === "criar-conta") {
      if (!(await adminQueChamou(req))) return erro("Só administradores podem fazer isso.", 403);
      const email = limpaEmail(corpo.email);
      const senha = String(corpo.senha ?? "");
      const nome = String(corpo.nome ?? "").trim();
      if (!nome) return erro("Informe o nome.");
      if (!emailValido(email)) return erro("E-mail inválido.");
      if (senha.length < 8) return erro("A senha precisa ter pelo menos 8 caracteres.");
      const feito = await criarAcesso(email, senha, { nome, cargo: String(corpo.cargo ?? "").trim(), papel: limpaPapel(corpo.papel), permissoes: limpaPermissoes(corpo.permissoes) }, false);
      if (feito.erro) return erro(feito.erro, 409);
      return resposta({ ok: true });
    }

    if (acao === "alterar-senha") {
      if (!(await adminQueChamou(req))) return erro("Só administradores podem fazer isso.", 403);
      const email = limpaEmail(corpo.email);
      const senha = String(corpo.senha ?? "");
      if (senha.length < 8) return erro("A senha precisa ter pelo menos 8 caracteres.");
      const { data: linha } = await admin.from("equipe").select("user_id").eq("email", email).maybeSingle();
      if (!linha) return erro("Pessoa não encontrada na equipe.", 404);
      const usuario = linha.user_id ? { id: linha.user_id as string } : await acharUsuario(email);
      if (!usuario) return erro("Esta pessoa ainda não tem login.", 404);
      const { error } = await admin.auth.admin.updateUserById(usuario.id, { password: senha });
      if (error) return erro(traduzir(error.message));
      return resposta({ ok: true });
    }

    return erro("Ação desconhecida.");
  } catch (e) {
    console.error(e);
    return erro("Erro no servidor. Tente de novo.", 500);
  }
});
