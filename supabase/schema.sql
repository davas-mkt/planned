-- Banco do Planned no Supabase.
-- Como usar: Supabase > SQL Editor > New query > cole este arquivo inteiro > Run.
-- Pode rodar de novo sem perder dados (tudo é "if not exists").
--
-- Uma tabela por tipo de lib/types.ts. As colunas seguem os mesmos nomes em
-- snake_case (clienteId -> cliente_id). Itens de orçamento e de compra ficam em
-- jsonb dentro da própria linha. Os ids são gerados no app (texto).
-- Sem chaves estrangeiras por enquanto: as regras de exclusão moram no app,
-- igual ao modo local.

create table if not exists clientes (
  id text primary key,
  nome text not null,
  telefone text not null default '',
  bairro text not null default '',
  endereco text not null default '',
  obs text not null default '',
  criado_em date
);

create table if not exists orcamentos (
  id text primary key,
  numero integer not null,
  cliente_id text not null,
  titulo text not null default '',
  descricao text not null default '',
  itens jsonb not null default '[]',
  outros_custos numeric(12,2) not null default 0,
  valor numeric(12,2) not null default 0,
  prazo_dias integer not null default 0,
  validade_dias integer not null default 0,
  condicoes text not null default '',
  situacao text not null default 'Rascunho',
  criado_em date,
  enviado_em date,
  respondido_em date,
  motivo_recusa text,
  pedido_id text
);

create table if not exists pedidos (
  id text primary key,
  numero integer not null,
  cliente_id text not null,
  orcamento_id text,
  titulo text not null default '',
  descricao text not null default '',
  valor numeric(12,2) not null default 0,
  custo_previsto numeric(12,2) not null default 0,
  etapa text not null default '',
  criado_em date,
  entrega date,
  entregue_em date,
  obs text not null default ''
);

create table if not exists parcelas (
  id text primary key,
  pedido_id text not null,
  descricao text not null default '',
  valor numeric(12,2) not null default 0,
  vencimento date, -- vazio = paga na entrega
  forma text not null default '',
  recebido_em date
);

create table if not exists compromissos (
  id text primary key,
  tipo text not null,
  data date,
  hora text not null default '',
  titulo text not null default '',
  cliente_id text,
  pedido_id text,
  endereco text not null default '',
  obs text not null default ''
);

create table if not exists despesas (
  id text primary key,
  descricao text not null default '',
  detalhe text not null default '',
  categoria text not null default '',
  forma text not null default '',
  valor numeric(12,2) not null default 0,
  vencimento date,
  pago_em date,
  compra_id text
);

create table if not exists materiais (
  id text primary key,
  nome text not null,
  detalhe text not null default '',
  categoria text not null default 'Outros',
  un text not null default '',
  qtd numeric(12,2) not null default 0,
  minimo numeric(12,2) not null default 0,
  custo numeric(12,2) not null default 0
);

create table if not exists movimentacoes (
  id text primary key,
  material_id text not null,
  tipo text not null,
  qtd numeric(12,2) not null default 0,
  data date,
  pedido_id text,
  compra_id text,
  obs text not null default ''
);

create table if not exists fornecedores (
  id text primary key,
  nome text not null,
  telefone text not null default '',
  contato text not null default '',
  obs text not null default ''
);

create table if not exists compras (
  id text primary key,
  numero integer not null,
  fornecedor_id text not null,
  itens jsonb not null default '[]',
  data date,
  previsao date,
  forma text not null default '',
  despesa_id text,
  obs text not null default ''
);

-- Dados da Planned (uma linha só).
create table if not exists config (
  id integer primary key default 1 check (id = 1),
  dados jsonb not null
);

create index if not exists orcamentos_cliente on orcamentos (cliente_id);
create index if not exists pedidos_cliente on pedidos (cliente_id);
create index if not exists parcelas_pedido on parcelas (pedido_id);
create index if not exists movimentacoes_material on movimentacoes (material_id);

-- Segurança: só entra quem fez login E está na lista da equipe.
-- Para dar acesso a alguém: crie o login em Authentication > Users e rode
--   insert into equipe (email, nome) values ('email@exemplo.com', 'Nome');
-- Para tirar o acesso: delete from equipe where email = 'email@exemplo.com';
create table if not exists public.equipe (
  email text primary key check (email = lower(email)),
  nome text not null default '',
  criado_em timestamptz not null default now()
);
alter table public.equipe enable row level security; -- sem regras: o app não lê esta tabela

create schema if not exists privado; -- fora da API pública
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.eh_da_equipe()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.equipe
    where email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;
revoke all on function privado.eh_da_equipe() from public, anon;
grant execute on function privado.eh_da_equipe() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['clientes','orcamentos','pedidos','parcelas','compromissos','despesas','materiais','movimentacoes','fornecedores','compras','config']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "acesso da equipe" on public.%I', t);
    execute format('create policy "acesso da equipe" on public.%I for all to authenticated using ((select privado.eh_da_equipe())) with check ((select privado.eh_da_equipe()))', t);
  end loop;
end $$;
