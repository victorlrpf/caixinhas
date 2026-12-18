-- Etapa 5: views de progresso e funções de convite

-- Progresso de cada caixinha (respeita o RLS de quem consulta)
create or replace view public.group_progress
with (security_invoker = true) as
select
  g.id as group_id,
  g.goal_cents,
  coalesce(d.total_cents, 0)::bigint as total_cents,
  case when g.goal_cents > 0
    then round(coalesce(d.total_cents, 0)::numeric * 100 / g.goal_cents, 1)
    else 0 end as percent,
  greatest(g.goal_cents - coalesce(d.total_cents, 0), 0)::bigint as remaining_cents,
  coalesce(d.deposits_count, 0)::int as deposits_count,
  coalesce(m.members_count, 0)::int as members_count,
  d.last_deposit_on,
  d.last_deposit_at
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
  select group_id, count(*) as members_count
  from public.group_members
  group by group_id
) m on m.group_id = g.id;

-- Quanto cada pessoa guardou, inclusive quem já saiu (ex-participante)
create or replace view public.member_totals
with (security_invoker = true) as
with people as (
  select group_id, user_id from public.group_members
  union
  select group_id, user_id from public.deposits
),
sums as (
  select group_id, user_id, sum(amount_cents) as total_cents, count(*) as deposits_count
  from public.deposits
  group by group_id, user_id
),
group_sums as (
  select group_id, sum(amount_cents) as total_cents
  from public.deposits
  group by group_id
)
select
  p.group_id,
  p.user_id,
  pr.full_name,
  pr.avatar_url,
  m.role,
  (m.user_id is not null) as is_member,
  coalesce(s.total_cents, 0)::bigint as total_cents,
  coalesce(s.deposits_count, 0)::int as deposits_count,
  case when coalesce(gs.total_cents, 0) > 0
    then round(coalesce(s.total_cents, 0)::numeric * 100 / gs.total_cents, 1)
    else 0 end as share_percent
from people p
left join public.profiles pr on pr.id = p.user_id
left join public.group_members m on m.group_id = p.group_id and m.user_id = p.user_id
left join sums s on s.group_id = p.group_id and s.user_id = p.user_id
left join group_sums gs on gs.group_id = p.group_id;

grant select on public.group_progress, public.member_totals to authenticated;
revoke all on public.group_progress, public.member_totals from anon;

-- Gera um código de 8 caracteres sem 0, O, 1 e I
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..8 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$$;

-- Dono cria um convite novo (revoga o anterior ainda ativo)
create or replace function public.create_invite(p_group_id uuid)
returns public.invites
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.invites;
  v_try int := 0;
begin
  if not public.is_owner(p_group_id) then
    raise exception 'Só o dono da caixinha pode gerar convite.';
  end if;
  if exists (select 1 from public.groups where id = p_group_id and archived_at is not null) then
    raise exception 'Caixinha arquivada não gera convite.';
  end if;

  update public.invites
     set revoked_at = now()
   where group_id = p_group_id and revoked_at is null;

  loop
    v_try := v_try + 1;
    begin
      insert into public.invites (group_id, code, created_by)
      values (p_group_id, public.generate_invite_code(), (select auth.uid()))
      returning * into v_invite;
      return v_invite;
    exception when unique_violation then
      if v_try >= 5 then
        raise;
      end if;
    end;
  end loop;
end;
$$;

-- Prévia de um convite, sem exigir ser membro
create or replace function public.preview_invite(p_code text)
returns table (
  group_id uuid,
  group_name text,
  emoji text,
  color text,
  owner_name text,
  members_count int,
  status text,
  already_member boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_invite public.invites;
  v_group public.groups;
  v_status text;
begin
  select * into v_invite from public.invites i where i.code = upper(btrim(p_code));
  if not found then
    return query select null::uuid, null::text, null::text, null::text, null::text, null::int,
      'not_found'::text, false;
    return;
  end if;

  select * into v_group from public.groups g where g.id = v_invite.group_id;

  v_status := case
    when v_invite.revoked_at is not null then 'revoked'
    when v_invite.expires_at is not null and v_invite.expires_at < now() then 'expired'
    when v_invite.max_uses is not null and v_invite.uses >= v_invite.max_uses then 'exhausted'
    when v_group.archived_at is not null then 'archived'
    else 'valid'
  end;

  return query
  select
    v_group.id,
    v_group.name,
    v_group.emoji,
    v_group.color,
    (select p.full_name from public.profiles p where p.id = v_group.owner_id),
    (select count(*)::int from public.group_members m where m.group_id = v_group.id),
    v_status,
    exists (
      select 1 from public.group_members m
      where m.group_id = v_group.id and m.user_id = (select auth.uid())
    );
end;
$$;

-- Entra na caixinha pelo código; devolve o id da caixinha
create or replace function public.join_group_by_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_invite public.invites;
  v_group public.groups;
begin
  if v_uid is null then
    raise exception 'Faça login para entrar na caixinha.';
  end if;

  select * into v_invite from public.invites i where i.code = upper(btrim(p_code)) for update;
  if not found then
    raise exception 'Convite não encontrado.';
  end if;

  select * into v_group from public.groups g where g.id = v_invite.group_id;

  if exists (select 1 from public.group_members m where m.group_id = v_group.id and m.user_id = v_uid) then
    return v_group.id;
  end if;

  if v_invite.revoked_at is not null then
    raise exception 'Este convite foi cancelado pelo dono da caixinha.';
  end if;
  if v_invite.expires_at is not null and v_invite.expires_at < now() then
    raise exception 'Este convite expirou. Peça um novo ao dono da caixinha.';
  end if;
  if v_invite.max_uses is not null and v_invite.uses >= v_invite.max_uses then
    raise exception 'Este convite já foi usado o máximo de vezes.';
  end if;
  if v_group.archived_at is not null then
    raise exception 'Esta caixinha está arquivada.';
  end if;

  insert into public.group_members (group_id, user_id, role) values (v_group.id, v_uid, 'member');
  update public.invites set uses = uses + 1 where id = v_invite.id;

  return v_group.id;
end;
$$;

revoke execute on function public.generate_invite_code() from public, anon, authenticated;
revoke execute on function public.create_invite(uuid) from public, anon;
revoke execute on function public.preview_invite(text) from public, anon;
revoke execute on function public.join_group_by_code(text) from public, anon;
grant execute on function public.create_invite(uuid) to authenticated;
grant execute on function public.preview_invite(text) to authenticated;
grant execute on function public.join_group_by_code(text) to authenticated;
