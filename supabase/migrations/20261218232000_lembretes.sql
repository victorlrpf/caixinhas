-- Lembretes de depósito.
-- Cada caixinha pode ter um dia do mês combinado. A partir desse dia, quem ainda não depositou
-- no mês vê um aviso no app e, se ligou as notificações no aparelho, recebe uma notificação
-- (uma vez por mês por caixinha). Em meses mais curtos vale o último dia do mês.
-- Não avisa em caixinha arquivada nem quando a meta já foi batida.

alter table public.groups
  add column reminder_day smallint check (reminder_day is null or reminder_day between 1 and 31);

-- Hoje no horário de Brasília
create or replace function public.today_brasilia()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Dia do lembrete no mês de p_day_in_month: o dia escolhido ou o último dia do mês
create or replace function public.reminder_due_on(p_day int, p_day_in_month date)
returns date
language sql
immutable
set search_path = ''
as $$
  select date_trunc('month', p_day_in_month)::date
    + (least(p_day,
             extract(day from date_trunc('month', p_day_in_month) + interval '1 month - 1 day')::int)
       - 1);
$$;

-- Situação do lembrete deste mês para quem está logado, uma linha por caixinha com lembrete
create or replace view public.my_deposit_reminders
with (security_invoker = true) as
select
  g.id as group_id,
  g.name as group_name,
  g.reminder_day,
  date_trunc('month', public.today_brasilia())::date as month,
  public.reminder_due_on(g.reminder_day, public.today_brasilia()) as due_on,
  exists (
    select 1 from public.deposits d
    where d.group_id = g.id
      and d.user_id = (select auth.uid())
      and d.deposited_on >= date_trunc('month', public.today_brasilia())::date
      and d.deposited_on < (date_trunc('month', public.today_brasilia()) + interval '1 month')::date
  ) as deposited_this_month,
  coalesce(p.total_cents, 0) >= g.goal_cents as goal_reached
from public.groups g
join public.group_members m on m.group_id = g.id and m.user_id = (select auth.uid())
left join public.group_progress p on p.group_id = g.id
where g.reminder_day is not null and g.archived_at is null;

grant select on public.my_deposit_reminders to authenticated;
revoke all on public.my_deposit_reminders from anon;

-- Aparelhos com notificação ligada (inscrição de Web Push do navegador)
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 2000),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  user_agent text check (user_agent is null or char_length(user_agent) <= 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_sent_at timestamptz
);

create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;

create policy "notificações: cada um vê os seus aparelhos"
  on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notificações: cada um apaga os seus aparelhos"
  on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));

-- Só endereços dos serviços de push dos navegadores (Chrome/Android, Firefox, Edge, Safari/iPhone)
create or replace function public.is_push_endpoint(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.apple\.com)/';
$$;

-- Liga a notificação deste aparelho para quem está logado. Se o aparelho estava ligado a outra
-- conta (alguém trocou de conta no mesmo celular), passa a ser de quem ligou agora.
-- Cada pessoa fica com no máximo 10 aparelhos (os mais antigos saem).
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Entre na sua conta para ligar as notificações.';
  end if;
  if not public.is_push_endpoint(p_endpoint) then
    raise exception 'Este navegador usa um serviço de notificação que o app não reconhece.';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_user, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 400))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        updated_at = now();

  delete from public.push_subscriptions
  where user_id = v_user
    and id not in (
      select id from public.push_subscriptions
      where user_id = v_user
      order by updated_at desc
      limit 10
    );
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- Quem já recebeu a notificação de cada caixinha no mês (para não repetir)
create table public.reminder_deliveries (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  month date not null,
  sent_at timestamptz not null default now(),
  primary key (group_id, user_id, month)
);

create index reminder_deliveries_user_id_idx on public.reminder_deliveries (user_id);

alter table public.reminder_deliveries enable row level security;
revoke all on public.reminder_deliveries from anon, authenticated;

-- Lembretes a enviar agora: participantes com aparelho ligado, de caixinhas com lembrete
-- vencido neste mês, sem depósito no mês, sem notificação já enviada no mês.
-- Só a função que envia (chave de serviço) pode chamar.
create or replace function public.due_deposit_reminders()
returns table (group_id uuid, group_name text, user_id uuid, reminder_day smallint, due_on date, month date)
language sql
stable
security definer
set search_path = ''
as $$
  with t as (
    select public.today_brasilia() as today,
           date_trunc('month', public.today_brasilia())::date as month
  )
  select g.id, g.name, m.user_id, g.reminder_day,
         public.reminder_due_on(g.reminder_day, t.today), t.month
  from t
  cross join public.groups g
  join public.group_members m on m.group_id = g.id
  left join public.group_progress p on p.group_id = g.id
  where g.reminder_day is not null
    and g.archived_at is null
    and coalesce(p.total_cents, 0) < g.goal_cents
    and public.reminder_due_on(g.reminder_day, t.today) <= t.today
    and not exists (
      select 1 from public.deposits d
      where d.group_id = g.id and d.user_id = m.user_id
        and d.deposited_on >= t.month
        and d.deposited_on < (t.month + interval '1 month')::date
    )
    and not exists (
      select 1 from public.reminder_deliveries r
      where r.group_id = g.id and r.user_id = m.user_id and r.month = t.month
    )
    and exists (select 1 from public.push_subscriptions s where s.user_id = m.user_id);
$$;

revoke execute on function public.due_deposit_reminders() from public, anon, authenticated;
grant execute on function public.due_deposit_reminders() to service_role;

-- Agendamento: todo dia às 9h de Brasília (12h UTC) o banco chama a função lembretes-deposito.
-- O segredo que a função confere fica no Vault com o nome lembretes_cron_secret
-- (criado na migration seguinte, lembretes_chaves).
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'lembretes-deposito',
  '0 12 * * *',
  $cron$
  select net.http_post(
    url := 'https://oaljgedwvteicoxtrjnt.supabase.co/functions/v1/lembretes-deposito',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets
                        where name = 'lembretes_cron_secret')
    ),
    body := '{"mode":"cron"}'::jsonb,
    timeout_milliseconds := 30000
  );
  $cron$
);
