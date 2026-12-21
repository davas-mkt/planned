-- Equipe com cargo, papel e permissões, e convites por link.
-- Rodar depois de schema.sql. Pode rodar de novo sem perder dados.
--
-- papel: 'admin' (tudo, inclusive a tela Equipe) ou 'colaborador' (só os módulos em permissoes).
-- permissoes: chaves dos módulos (ver lib/permissoes.ts): inicio, orcamentos, pedidos, compras,
--   clientes, recebimentos, agenda, financeiro, estoque, relatorios, configuracoes.
-- As permissões escondem e bloqueiam as telas no app. O banco exige estar na equipe e ativo;
-- quem não é admin não lê a lista da equipe nem os convites.

alter table public.equipe add column if not exists id uuid not null default gen_random_uuid();
alter table public.equipe add column if not exists cargo text not null default '';
alter table public.equipe add column if not exists papel text not null default 'colaborador';
alter table public.equipe add column if not exists permissoes text[] not null default '{}';
alter table public.equipe add column if not exists ativo boolean not null default true;
alter table public.equipe add column if not exists user_id uuid;
do $$ begin
  alter table public.equipe add constraint equipe_papel check (papel in ('admin', 'colaborador'));
exception when duplicate_object then null; end $$;
create unique index if not exists equipe_id on public.equipe (id);

create table if not exists public.convites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  nome text not null default '',
  cargo text not null default '',
  papel text not null default 'colaborador' check (papel in ('admin', 'colaborador')),
  permissoes text[] not null default '{}',
  criado_por text not null default '',
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  usado_em timestamptz,
  usado_por text
);
alter table public.convites enable row level security;

-- Quem está na equipe e ativo.
create or replace function privado.eh_da_equipe()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.equipe
    where ativo and email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;

-- Quem é administrador ativo.
create or replace function privado.eh_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.equipe
    where ativo and papel = 'admin' and email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;
revoke all on function privado.eh_da_equipe() from public, anon;
revoke all on function privado.eh_admin() from public, anon;
grant execute on function privado.eh_da_equipe() to authenticated;
grant execute on function privado.eh_admin() to authenticated;

-- Equipe: cada um lê a própria linha; o admin lê e altera todas.
drop policy if exists "ver a propria linha ou admin" on public.equipe;
create policy "ver a propria linha ou admin" on public.equipe for select to authenticated
  using (email = (select lower(coalesce(auth.jwt() ->> 'email', ''))) or (select privado.eh_admin()));
drop policy if exists "admin altera" on public.equipe;
create policy "admin altera" on public.equipe for update to authenticated
  using ((select privado.eh_admin())) with check ((select privado.eh_admin()));
drop policy if exists "admin inclui" on public.equipe;
create policy "admin inclui" on public.equipe for insert to authenticated with check ((select privado.eh_admin()));
drop policy if exists "admin exclui" on public.equipe;
create policy "admin exclui" on public.equipe for delete to authenticated using ((select privado.eh_admin()));

-- Convites: só o admin vê e cria. Quem recebe o link usa a função "equipe" (servidor).
drop policy if exists "admin gerencia convites" on public.convites;
create policy "admin gerencia convites" on public.convites for all to authenticated
  using ((select privado.eh_admin())) with check ((select privado.eh_admin()));

-- Nunca ficar sem administrador ativo.
create or replace function privado.manter_um_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.equipe where ativo and papel = 'admin') then
    raise exception 'É preciso ter pelo menos um administrador ativo.' using errcode = 'P0001';
  end if;
  return null;
end $$;
drop trigger if exists manter_um_admin on public.equipe;
create constraint trigger manter_um_admin after update or delete on public.equipe
  deferrable initially immediate for each row execute function privado.manter_um_admin();
