-- Armazenamento da logo (Supabase Storage). Rodar depois de equipe.sql.
-- Pasta pública "marca": a logo aparece no PDF e no sistema por um endereço fixo.
-- Só quem está na equipe envia ou apaga arquivos. SVG fica de fora (pode carregar código).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marca', 'marca', true, 3145728, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "equipe envia logo" on storage.objects;
create policy "equipe envia logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'marca' and (select privado.eh_da_equipe()));
drop policy if exists "equipe troca logo" on storage.objects;
create policy "equipe troca logo" on storage.objects for update to authenticated
  using (bucket_id = 'marca' and (select privado.eh_da_equipe()));
drop policy if exists "equipe apaga logo" on storage.objects;
create policy "equipe apaga logo" on storage.objects for delete to authenticated
  using (bucket_id = 'marca' and (select privado.eh_da_equipe()));
