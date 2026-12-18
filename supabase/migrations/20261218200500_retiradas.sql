-- Retiradas: registrar quando alguém tira dinheiro da caixinha.
-- Segue o padrão dos depósitos: quem tirou, valor, dia, banco de onde saiu e um motivo opcional.
-- A retirada desconta do total da caixinha e do saldo da pessoa na hora.
-- Regra de saldo: cada pessoa só tira até o que ela tem na caixinha (depósitos menos retiradas),
-- então nem o saldo da pessoa nem o da caixinha ficam negativos.

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  amount_cents bigint not null check (amount_cents > 0),
  institution text not null check (char_length(btrim(institution)) between 1 and 60),
  withdrawn_on date not null,
  reason text check (reason is null or char_length(reason) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index withdrawals_group_day_idx on public.withdrawals (group_id, withdrawn_on desc);
create index withdrawals_user_id_idx on public.withdrawals (user_id);

create trigger withdrawals_set_updated_at before update on public.withdrawals
  for each row execute function public.set_updated_at();

-- Formata centavos como "R$ 1.234,56" para as mensagens de erro
create or replace function public.format_brl(p_cents bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'R$ ' || translate(to_char(p_cents / 100.0, 'FM999,999,999,990.00'), ',.', '.,');
$$;

-- Saldo de uma pessoa numa caixinha: depósitos menos retiradas
create or replace function public.member_balance(p_group_id uuid, p_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((select sum(amount_cents) from public.deposits
              where group_id = p_group_id and user_id = p_user_id), 0)
    - coalesce((select sum(amount_cents) from public.withdrawals
                where group_id = p_group_id and user_id = p_user_id), 0);
$$;

-- Trava por pessoa e caixinha, para dois registros ao mesmo tempo não furarem o saldo
create or replace function public.lock_member_balance(p_group_id uuid, p_user_id uuid)
returns void
language sql
volatile
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended(p_group_id::text || ':' || p_user_id::text, 0));
$$;

-- Retirada: dia não pode ser futuro, caixinha arquivada não aceita, edição não troca
-- caixinha nem autor, e o valor não pode passar do saldo da pessoa.
create or replace function public.withdrawals_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_available bigint;
begin
  if new.withdrawn_on > (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'O dia da retirada não pode ser depois de hoje.';
  end if;
  if tg_op = 'UPDATE' then
    if new.group_id is distinct from old.group_id or new.user_id is distinct from old.user_id then
      raise exception 'Não é possível trocar a caixinha nem o autor da retirada.';
    end if;
  end if;
  if exists (
    select 1 from public.groups g where g.id = new.group_id and g.archived_at is not null
  ) then
    raise exception 'Esta caixinha está arquivada e não aceita retiradas.';
  end if;

  perform public.lock_member_balance(new.group_id, new.user_id);
  v_available := public.member_balance(new.group_id, new.user_id);
  if tg_op = 'UPDATE' then
    v_available := v_available + old.amount_cents;
  end if;
  if new.amount_cents > v_available then
    raise exception 'Você só pode tirar até %, que é o seu saldo nesta caixinha.',
      public.format_brl(greatest(v_available, 0));
  end if;
  return new;
end;
$$;

create trigger withdrawals_guard before insert or update on public.withdrawals
  for each row execute function public.withdrawals_guard();

-- Depósito: diminuir ou apagar não pode deixar o saldo da pessoa negativo
-- (por exemplo, apagar um depósito cujo dinheiro já foi retirado).
create or replace function public.deposits_balance_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_after bigint;
begin
  -- Caixinha sendo excluída: tudo some junto, não há saldo para proteger
  if not exists (select 1 from public.groups g where g.id = old.group_id) then
    return coalesce(new, old);
  end if;

  perform public.lock_member_balance(old.group_id, old.user_id);
  v_after := public.member_balance(old.group_id, old.user_id) - old.amount_cents;
  if tg_op = 'UPDATE' then
    v_after := v_after + new.amount_cents;
  end if;
  if v_after < 0 then
    if tg_op = 'DELETE' then
      raise exception 'Não dá para apagar este depósito: parte desse dinheiro já foi retirada, e o saldo da pessoa ficaria negativo. Apague a retirada antes.';
    else
      raise exception 'O valor não pode ficar tão baixo: parte desse dinheiro já foi retirada. O mínimo agora é %.',
        public.format_brl(old.amount_cents - (public.member_balance(old.group_id, old.user_id)));
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger deposits_balance_guard before update of amount_cents or delete on public.deposits
  for each row execute function public.deposits_balance_guard();

revoke execute on function public.withdrawals_guard() from public, anon, authenticated;
revoke execute on function public.deposits_balance_guard() from public, anon, authenticated;
revoke execute on function public.lock_member_balance(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.member_balance(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.format_brl(bigint) from public, anon, authenticated;

-- Quem fez retirada (mesmo tendo saído) continua visível para quem divide a caixinha
create or replace function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members a
    join public.group_members b on b.group_id = a.group_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user_id
  ) or exists (
    select 1
    from public.deposits d
    join public.group_members m on m.group_id = d.group_id
    where m.user_id = (select auth.uid()) and d.user_id = p_user_id
  ) or exists (
    select 1
    from public.withdrawals w
    join public.group_members m on m.group_id = w.group_id
    where m.user_id = (select auth.uid()) and w.user_id = p_user_id
  );
$$;

-- RLS igual à dos depósitos
alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from anon;

create policy "retiradas: membros leem"
  on public.withdrawals for select to authenticated
  using (public.is_member(group_id));

create policy "retiradas: membro registra em seu nome"
  on public.withdrawals for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_member(group_id));

create policy "retiradas: autor edita"
  on public.withdrawals for update to authenticated
  using (user_id = (select auth.uid()) and public.is_member(group_id))
  with check (user_id = (select auth.uid()) and public.is_member(group_id));

create policy "retiradas: autor ou dono apaga"
  on public.withdrawals for delete to authenticated
  using (
    (user_id = (select auth.uid()) and public.is_member(group_id))
    or public.is_owner(group_id)
  );

-- Progresso: total_cents agora é o saldo (depósitos menos retiradas).
-- As colunas novas ficam no fim para manter as antigas no lugar.
create or replace view public.group_progress
with (security_invoker = true) as
select
  g.id as group_id,
  g.goal_cents,
  (coalesce(d.total_cents, 0) - coalesce(w.total_cents, 0))::bigint as total_cents,
  case when g.goal_cents > 0
    then round(greatest(coalesce(d.total_cents, 0) - coalesce(w.total_cents, 0), 0)::numeric * 100
               / g.goal_cents, 1)
    else 0 end as percent,
  greatest(g.goal_cents - (coalesce(d.total_cents, 0) - coalesce(w.total_cents, 0)), 0)::bigint
    as remaining_cents,
  coalesce(d.deposits_count, 0)::int as deposits_count,
  coalesce(m.members_count, 0)::int as members_count,
  d.last_deposit_on,
  d.last_deposit_at,
  coalesce(d.total_cents, 0)::bigint as deposited_cents,
  coalesce(w.total_cents, 0)::bigint as withdrawn_cents,
  coalesce(w.withdrawals_count, 0)::int as withdrawals_count,
  w.last_withdrawal_on
from public.groups g
left join (
  select group_id,
         sum(amount_cents) as total_cents,
         count(*) as deposits_count,
         max(deposited_on) as last_deposit_on,
         max(created_at) as last_deposit_at
  from public.deposits
  group by group_id
) d on d.group_id = g.id
left join (
  select group_id,
         sum(amount_cents) as total_cents,
         count(*) as withdrawals_count,
         max(withdrawn_on) as last_withdrawal_on
  from public.withdrawals
  group by group_id
) w on w.group_id = g.id
left join (
  select group_id, count(*) as members_count
  from public.group_members
  group by group_id
) m on m.group_id = g.id;

-- Saldo por pessoa: total_cents agora é depósitos menos retiradas
create or replace view public.member_totals
with (security_invoker = true) as
with people as (
  select group_id, user_id from public.group_members
  union
  select group_id, user_id from public.deposits
  union
  select group_id, user_id from public.withdrawals
),
dep as (
  select group_id, user_id, sum(amount_cents) as total_cents, count(*) as deposits_count
  from public.deposits
  group by group_id, user_id
),
wd as (
  select group_id, user_id, sum(amount_cents) as total_cents, count(*) as withdrawals_count
  from public.withdrawals
  group by group_id, user_id
),
balances as (
  select p.group_id, p.user_id,
         coalesce(dep.total_cents, 0) - coalesce(wd.total_cents, 0) as balance_cents
  from people p
  left join dep on dep.group_id = p.group_id and dep.user_id = p.user_id
  left join wd on wd.group_id = p.group_id and wd.user_id = p.user_id
),
group_sums as (
  select group_id, sum(greatest(balance_cents, 0)) as total_cents
  from balances
  group by group_id
)
select
  p.group_id,
  p.user_id,
  pr.full_name,
  pr.avatar_url,
  m.role,
  (m.user_id is not null) as is_member,
  b.balance_cents::bigint as total_cents,
  coalesce(dep.deposits_count, 0)::int as deposits_count,
  case when coalesce(gs.total_cents, 0) > 0
    then round(greatest(b.balance_cents, 0)::numeric * 100 / gs.total_cents, 1)
    else 0 end as share_percent,
  coalesce(dep.total_cents, 0)::bigint as deposited_cents,
  coalesce(wd.total_cents, 0)::bigint as withdrawn_cents,
  coalesce(wd.withdrawals_count, 0)::int as withdrawals_count
from people p
join balances b on b.group_id = p.group_id and b.user_id = p.user_id
left join public.profiles pr on pr.id = p.user_id
left join public.group_members m on m.group_id = p.group_id and m.user_id = p.user_id
left join dep on dep.group_id = p.group_id and dep.user_id = p.user_id
left join wd on wd.group_id = p.group_id and wd.user_id = p.user_id
left join group_sums gs on gs.group_id = p.group_id;

grant select on public.group_progress, public.member_totals to authenticated;
revoke all on public.group_progress, public.member_totals from anon;
