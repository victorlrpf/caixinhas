-- Chaves das notificações de lembrete, guardadas no Vault do Supabase.
-- - lembretes_cron_secret: gerado aqui mesmo no banco; o agendamento manda esse segredo para a função
--   lembretes-deposito, que confere antes de enviar.
-- - lembretes_vapid_keys / lembretes_vapid_public: geradas pela própria função na primeira vez que roda
--   (modo "setup") e guardadas aqui. A chave privada nunca sai do Supabase.
-- O app lê só a chave pública (push_public_key), que não é segredo.

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'lembretes_cron_secret',
  'Segredo que o agendamento envia para a função lembretes-deposito'
)
where not exists (select 1 from vault.secrets where name = 'lembretes_cron_secret');

-- Segredos para a função (só chave de serviço)
create or replace function public.reminder_secrets()
returns table (cron_secret text, vapid_keys text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select decrypted_secret from vault.decrypted_secrets where name = 'lembretes_cron_secret'),
    (select decrypted_secret from vault.decrypted_secrets where name = 'lembretes_vapid_keys');
$$;

-- Guarda as chaves geradas pela função, só se ainda não existirem (trocar as chaves
-- desligaria as notificações de todo mundo)
create or replace function public.store_vapid_keys(p_keys text, p_public text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from vault.secrets where name = 'lembretes_vapid_keys') then
    return false;
  end if;
  perform vault.create_secret(p_keys, 'lembretes_vapid_keys', 'Chaves VAPID (JWK) das notificações de lembrete');
  perform vault.create_secret(p_public, 'lembretes_vapid_public', 'Chave pública VAPID (base64url)');
  return true;
end;
$$;

-- Chave pública que o navegador usa para ligar as notificações
create or replace function public.push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'lembretes_vapid_public';
$$;

revoke execute on function public.reminder_secrets() from public, anon, authenticated;
revoke execute on function public.store_vapid_keys(text, text) from public, anon, authenticated;
revoke execute on function public.push_public_key() from public, anon;
grant execute on function public.reminder_secrets() to service_role;
grant execute on function public.store_vapid_keys(text, text) to service_role;
grant execute on function public.push_public_key() to authenticated;
