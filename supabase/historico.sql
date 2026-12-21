-- Histórico de quem fez o quê. Rodar depois de schema.sql e equipe.sql.
-- Cada criação, alteração ou exclusão nas tabelas do sistema vira uma linha em "historico",
-- gravada pelo próprio banco (gatilho): não depende do app e ninguém consegue apagar ou forjar.
-- Em alterações, guarda só os campos que mudaram (antes e depois).
-- Só administradores leem o histórico.

create table if not exists public.historico (
  id bigint generated always as identity primary key,
  em timestamptz not null default now(),
  email text not null default '',
  nome text not null default '',
  tabela text not null,
  registro text not null default '',
  acao text not null check (acao in ('criou', 'alterou', 'excluiu')),
  rotulo text not null default '',
  numero integer,
  antes jsonb,
  depois jsonb
);
create index if not exists historico_em on public.historico (em desc);
create index if not exists historico_registro on public.historico (tabela, registro, em desc);
create index if not exists historico_email on public.historico (email, em desc);

alter table public.historico enable row level security;
drop policy if exists "admin le o historico" on public.historico;
create policy "admin le o historico" on public.historico for select to authenticated using ((select privado.eh_admin()));
-- Sem regras de inclusão, alteração ou exclusão: só o gatilho grava.

create or replace function privado.registrar_historico()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(coalesce((select auth.jwt() ->> 'email'), ''));
  v_nome text := '';
  r_novo jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  r_velho jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  r jsonb := coalesce(r_novo, r_velho);
  v_antes jsonb;
  v_depois jsonb;
  k text;
begin
  if v_email <> '' then
    select e.nome into v_nome from public.equipe e where e.email = v_email;
  end if;

  if tg_op = 'UPDATE' then
    v_antes := '{}'::jsonb;
    v_depois := '{}'::jsonb;
    if tg_table_name = 'config' then
      -- Configurações ficam num jsonb só: compara chave a chave dentro de "dados".
      for k in select jsonb_object_keys(coalesce(r_novo -> 'dados', '{}') || coalesce(r_velho -> 'dados', '{}')) loop
        if (r_novo -> 'dados' -> k) is distinct from (r_velho -> 'dados' -> k) then
          v_antes := v_antes || jsonb_build_object(k, r_velho -> 'dados' -> k);
          v_depois := v_depois || jsonb_build_object(k, r_novo -> 'dados' -> k);
        end if;
      end loop;
    else
      for k in select jsonb_object_keys(r_novo) loop
        if (r_novo -> k) is distinct from (r_velho -> k) then
          v_antes := v_antes || jsonb_build_object(k, r_velho -> k);
          v_depois := v_depois || jsonb_build_object(k, r_novo -> k);
        end if;
      end loop;
    end if;
    if v_depois = '{}'::jsonb then
      return null; -- nada mudou de verdade
    end if;
  elsif tg_op = 'INSERT' then
    v_depois := r_novo;
  else
    v_antes := r_velho;
  end if;

  -- Logo em imagem embutida não entra no histórico (é grande e não ajuda a ler).
  if tg_table_name = 'config' then
    if v_antes ? 'logo' and coalesce(v_antes ->> 'logo', '') like 'data:%' then v_antes := jsonb_set(v_antes, '{logo}', '"(imagem)"'); end if;
    if v_depois ? 'logo' and coalesce(v_depois ->> 'logo', '') like 'data:%' then v_depois := jsonb_set(v_depois, '{logo}', '"(imagem)"'); end if;
  end if;

  insert into public.historico (email, nome, tabela, registro, acao, rotulo, numero, antes, depois)
  values (
    v_email,
    coalesce(v_nome, ''),
    tg_table_name,
    coalesce(r ->> 'id', ''),
    case tg_op when 'INSERT' then 'criou' when 'DELETE' then 'excluiu' else 'alterou' end,
    coalesce(r ->> 'titulo', r ->> 'nome', r ->> 'descricao', ''),
    case when (r ->> 'numero') ~ '^\d+$' then (r ->> 'numero')::integer end,
    v_antes,
    v_depois
  );
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['clientes','orcamentos','pedidos','parcelas','compromissos','despesas','materiais','movimentacoes','fornecedores','compras','config']
  loop
    execute format('drop trigger if exists registrar_historico on public.%I', t);
    execute format('create trigger registrar_historico after insert or update or delete on public.%I for each row execute function privado.registrar_historico()', t);
  end loop;
end $$;
