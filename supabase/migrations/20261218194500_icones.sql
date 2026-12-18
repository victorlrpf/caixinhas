-- Visual sem emojis: a caixinha guarda a chave de um ícone (lucide) em vez de um emoji

alter table public.groups rename column emoji to icon;
alter table public.groups drop constraint if exists groups_emoji_check;

update public.groups set icon = case icon
  when '🐷' then 'piggy-bank'
  when '✈️' then 'plane'
  when '🏖️' then 'palmtree'
  when '🎁' then 'gift'
  when '🏠' then 'house'
  when '🚗' then 'car'
  when '🎓' then 'graduation-cap'
  when '💍' then 'gem'
  when '🎉' then 'party-popper'
  when '🍕' then 'pizza'
  when '⚽' then 'trophy'
  when '💰' then 'wallet'
  else 'piggy-bank'
end;

alter table public.groups alter column icon set default 'piggy-bank';
alter table public.groups add constraint groups_icon_check check (icon in (
  'piggy-bank', 'plane', 'palmtree', 'gift', 'house', 'car',
  'graduation-cap', 'gem', 'party-popper', 'pizza', 'trophy', 'wallet'
));

drop function if exists public.preview_invite(text);

create function public.preview_invite(p_code text)
returns table (
  group_id uuid,
  group_name text,
  icon text,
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
    v_group.icon,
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

revoke execute on function public.preview_invite(text) from public, anon;
grant execute on function public.preview_invite(text) to authenticated;
