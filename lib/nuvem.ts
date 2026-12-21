// Ponte entre o banco local (DB) e o Supabase.
// O app continua trabalhando com o objeto DB inteiro em memória; aqui ficam:
// - a leitura de todas as tabelas para montar o DB;
// - a comparação entre o último estado salvo e o atual, gravando só o que mudou.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Config, DB } from "./types";
import { configPadrao, VERSAO_DB } from "./seed";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** true quando o .env.local tem as chaves do Supabase. Sem elas, o app roda no modo local. */
export const nuvemAtiva = Boolean(URL && CHAVE);

let cliente: SupabaseClient | null = null;
export function supabase() {
  if (!nuvemAtiva) throw new Error("Supabase não configurado");
  cliente ??= createClient(URL, CHAVE, { auth: { persistSession: true, autoRefreshToken: true } });
  return cliente;
}

/* ---------- Tabelas ---------- */

export type Colecao = Exclude<keyof DB, "versao" | "config">;

// Ordem de gravação (quem é referenciado vem antes). Exclusões vão na ordem inversa.
export const COLECOES: Colecao[] = ["clientes", "fornecedores", "materiais", "orcamentos", "pedidos", "parcelas", "compromissos", "compras", "despesas", "movimentacoes"];

// Campos que podem faltar no objeto (vêm como null do banco e viram undefined no app).
const OPCIONAIS: Partial<Record<Colecao, string[]>> = {
  orcamentos: ["enviadoEm", "respondidoEm", "motivoRecusa", "pedidoId"],
  pedidos: ["orcamentoId", "entregueEm"],
  parcelas: ["recebidoEm"],
  compromissos: ["clienteId", "pedidoId"],
  despesas: ["pagoEm", "compraId"],
  movimentacoes: ["pedidoId", "compraId"],
  compras: ["despesaId"],
};
// Campos em que null tem significado e deve continuar null.
const NULO_VALE: Partial<Record<Colecao, string[]>> = { parcelas: ["vencimento"] };
// Colunas date: string vazia vira null ao gravar.
const DATAS = new Set(["criadoEm", "enviadoEm", "respondidoEm", "entrega", "entregueEm", "vencimento", "recebidoEm", "data", "pagoEm", "previsao"]);
// Colunas numeric: o Supabase pode devolver como texto.
const NUMEROS = new Set(["numero", "outrosCustos", "valor", "prazoDias", "validadeDias", "custoPrevisto", "qtd", "minimo", "custo"]);

const paraSnake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const paraCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

type Linha = Record<string, unknown>;

export function paraLinha(tabela: Colecao, obj: object): Linha {
  const out: Linha = {};
  // Opcional ausente grava null, senão o upsert manteria o valor antigo do banco.
  for (const k of OPCIONAIS[tabela] ?? []) out[paraSnake(k)] = null;
  for (const [k, v] of Object.entries(obj)) {
    out[paraSnake(k)] = v === undefined || (v === "" && DATAS.has(k)) ? null : v;
  }
  return out;
}

export function deLinha<T>(tabela: Colecao, linha: Linha): T {
  const opc = OPCIONAIS[tabela] ?? [];
  const nulo = NULO_VALE[tabela] ?? [];
  const out: Linha = {};
  for (const [col, v] of Object.entries(linha)) {
    const k = paraCamel(col);
    if (v === null) {
      if (nulo.includes(k)) out[k] = null;
      else if (!opc.includes(k)) out[k] = "";
      continue;
    }
    out[k] = NUMEROS.has(k) && typeof v === "string" ? Number(v) : v;
  }
  return out as T;
}

/* ---------- Leitura ---------- */

export function dbVazio(): DB {
  return {
    versao: VERSAO_DB,
    clientes: [], orcamentos: [], pedidos: [], parcelas: [], compromissos: [],
    despesas: [], materiais: [], movimentacoes: [], fornecedores: [], compras: [],
    config: configPadrao,
  };
}

async function lerTudo(sb: SupabaseClient, tabela: string) {
  // O Supabase devolve no máximo 1000 linhas por vez; pagina até acabar.
  const out: Linha[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await sb.from(tabela).select("*").range(de, de + 999);
    if (error) throw error;
    out.push(...(data as Linha[]));
    if (!data || data.length < 1000) return out;
  }
}

export async function carregar(): Promise<{ db: DB; vazio: boolean }> {
  const sb = supabase();
  const db = dbVazio();
  const [cfg, ...listas] = await Promise.all([
    sb.from("config").select("dados").eq("id", 1).maybeSingle(),
    ...COLECOES.map((t) => lerTudo(sb, t)),
  ]);
  if (cfg.error) throw cfg.error;
  COLECOES.forEach((t, i) => {
    (db as Record<Colecao, unknown[]>)[t] = listas[i].map((l) => deLinha(t, l));
  });
  if (cfg.data?.dados) db.config = { ...configPadrao, ...(cfg.data.dados as Config) };
  const vazio = !cfg.data && COLECOES.every((t) => db[t].length === 0);
  return { db, vazio };
}

/* ---------- Gravação ---------- */

export type Mudancas = {
  upserts: Partial<Record<Colecao, Linha[]>>;
  exclusoes: Partial<Record<Colecao, string[]>>;
  config?: Config;
};

/** JSON com as chaves em ordem: o banco devolve as colunas numa ordem diferente da do app. */
function assinatura(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(assinatura).join(",")}]`;
  if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${assinatura(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(x) ?? "null";
}

/** O que mudou de `antes` para `depois`. Compara cada registro pelo id. */
export function diferencas(antes: DB, depois: DB): Mudancas {
  const m: Mudancas = { upserts: {}, exclusoes: {} };
  for (const t of COLECOES) {
    const a = antes[t] as { id: string }[];
    const d = depois[t] as { id: string }[];
    if (a === d) continue;
    const velhos = new Map(a.map((x) => [x.id, assinatura(x)]));
    const novos = new Set(d.map((x) => x.id));
    const up = d.filter((x) => velhos.get(x.id) !== assinatura(x)).map((x) => paraLinha(t, x));
    const del = a.filter((x) => !novos.has(x.id)).map((x) => x.id);
    if (up.length) m.upserts[t] = up;
    if (del.length) m.exclusoes[t] = del;
  }
  if (antes.config !== depois.config && assinatura(antes.config) !== assinatura(depois.config)) m.config = depois.config;
  return m;
}

export function temMudanca(m: Mudancas) {
  return Boolean(m.config) || Object.keys(m.upserts).length > 0 || Object.keys(m.exclusoes).length > 0;
}

/** O banco recusou por falta de permissão: o login não está na tabela equipe. */
export function semPermissao(e: unknown) {
  const err = e as { code?: string; message?: string } | null;
  return err?.code === "42501" || /row-level security|permission denied/i.test(err?.message ?? "");
}

export async function gravar(m: Mudancas) {
  const sb = supabase();
  if (m.config) {
    const { error } = await sb.from("config").upsert({ id: 1, dados: m.config });
    if (error) throw error;
  }
  for (const t of COLECOES) {
    const linhas = m.upserts[t];
    if (!linhas?.length) continue;
    const { error } = await sb.from(t).upsert(linhas);
    if (error) throw error;
  }
  for (const t of [...COLECOES].reverse()) {
    const ids = m.exclusoes[t];
    if (!ids?.length) continue;
    const { error } = await sb.from(t).delete().in("id", ids);
    if (error) throw error;
  }
}

/* ---------- Arquivos (Supabase Storage) ---------- */

/**
 * Envia a logo para a pasta pública "marca" e devolve o endereço dela.
 * A imagem é reduzida para no máximo 1200 px (boa para PDF e tela) e salva em PNG,
 * mantendo o fundo transparente. Cada envio vira um arquivo novo, para o navegador
 * não mostrar a logo antiga guardada em cache.
 */
export async function enviarLogo(file: File): Promise<string> {
  const png = await reduzirImagem(file, 1200);
  const caminho = `logo-${Date.now()}.png`;
  const sb = supabase();
  const { error } = await sb.storage.from("marca").upload(caminho, png, { contentType: "image/png", cacheControl: "31536000", upsert: false });
  if (error) throw error;
  return sb.storage.from("marca").getPublicUrl(caminho).data.publicUrl;
}

/** Apaga do armazenamento uma logo antiga (só se for da pasta "marca"). */
export async function apagarLogo(url: string | undefined) {
  const marca = "/storage/v1/object/public/marca/";
  if (!url || !url.includes(marca)) return;
  await supabase().storage.from("marca").remove([url.split(marca)[1]]);
}

function reduzirImagem(file: File, max: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
      globalThis.URL.revokeObjectURL(img.src);
      cv.toBlob((b) => (b ? resolve(b) : reject(new Error("Não foi possível ler a imagem."))), "image/png");
    };
    img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
    img.src = globalThis.URL.createObjectURL(file);
  });
}
