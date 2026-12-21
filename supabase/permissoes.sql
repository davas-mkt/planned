-- Permissões por tabela no banco. Rodar depois de equipe.sql.
-- Antes: quem estava na equipe lia e gravava todas as tabelas, e as permissões só
-- escondiam as telas. Agora o banco só entrega (e só aceita gravar) uma tabela para quem
-- tem pelo menos um dos módulos que usam aquela tabela. Administrador vê tudo.
--
-- Os módulos se cruzam, então algumas permissões incluem dados de outra área:
--   Pedidos       -> também materiais usados e agenda; NÃO inclui pagamentos (parcelas).
--                    Sem acesso às parcelas, o app não deixa criar nem excluir pedido.
--   Orçamentos    -> também cria pedido e parcelas ao aprovar
--   Compras       -> também as entradas no estoque e SÓ as despesas geradas por compras
--                    (aluguel, energia etc. ficam só com Financeiro)
--   Configurações -> também os pedidos (para renomear etapas)
-- O mapa abaixo é a mesma regra de lib/permissoes.ts (TABELAS_POR_MODULO).

create or replace function privado.pode_algum(modulos text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.equipe
    where ativo
      and email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
      and (papel = 'admin' or permissoes && modulos)
  );
$$;
revoke all on function privado.pode_algum(text[]) from public, anon;
grant execute on function privado.pode_algum(text[]) to authenticated;

do $$
declare
  regra record;
begin
  for regra in
    select * from (values
      ('clientes',      array['inicio','orcamentos','pedidos','clientes','recebimentos','agenda','financeiro','relatorios']),
      ('orcamentos',    array['inicio','orcamentos','clientes','relatorios']),
      ('pedidos',       array['inicio','orcamentos','pedidos','clientes','recebimentos','agenda','financeiro','estoque','relatorios','configuracoes']),
      ('parcelas',      array['inicio','orcamentos','clientes','recebimentos','financeiro','relatorios']),
      ('compromissos',  array['inicio','pedidos','clientes','agenda']),
      ('materiais',     array['inicio','pedidos','compras','estoque','relatorios']),
      ('movimentacoes', array['inicio','pedidos','compras','estoque','relatorios']),
      ('fornecedores',  array['inicio','compras','financeiro','relatorios']),
      ('compras',       array['inicio','compras','financeiro','estoque','relatorios'])
    ) as t(tabela, modulos)
  loop
    execute format('drop policy if exists "acesso da equipe" on public.%I', regra.tabela);
    execute format('drop policy if exists "acesso por modulo" on public.%I', regra.tabela);
    execute format(
      'create policy "acesso por modulo" on public.%I for all to authenticated using ((select privado.pode_algum(%L::text[]))) with check ((select privado.pode_algum(%L::text[])))',
      regra.tabela, regra.modulos, regra.modulos
    );
  end loop;
end $$;

-- Despesas: Financeiro vê todas; quem só tem Compras vê e grava só as despesas das compras.
drop policy if exists "acesso da equipe" on public.despesas;
drop policy if exists "acesso por modulo" on public.despesas;
create policy "acesso por modulo" on public.despesas for all to authenticated
  using ((select privado.pode_algum(array['inicio','financeiro','relatorios'])) or (compra_id is not null and (select privado.pode_algum(array['compras']))))
  with check ((select privado.pode_algum(array['inicio','financeiro','relatorios'])) or (compra_id is not null and (select privado.pode_algum(array['compras']))));

-- Configurações: toda a equipe lê (etapas, formas de pagamento, dados da empresa);
-- só quem tem o módulo Configurações altera.
drop policy if exists "acesso da equipe" on public.config;
drop policy if exists "equipe le config" on public.config;
drop policy if exists "configuracoes altera config" on public.config;
drop policy if exists "configuracoes inclui config" on public.config;
create policy "equipe le config" on public.config for select to authenticated using ((select privado.eh_da_equipe()));
create policy "configuracoes altera config" on public.config for update to authenticated
  using ((select privado.pode_algum(array['configuracoes']))) with check ((select privado.pode_algum(array['configuracoes'])));
create policy "configuracoes inclui config" on public.config for insert to authenticated
  with check ((select privado.pode_algum(array['configuracoes'])));
