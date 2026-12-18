-- Etapa 3: gatilhos e funções

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger groups_set_updated_at before update on public.groups
  for each row execute function public.set_updated_at();
create trigger deposits_set_updated_at before update on public.deposits
  for each row execute function public.set_updated_at();

-- Cadastro cria o perfil com o nome informado
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  if char_length(v_name) < 2 then
    v_name := split_part(coalesce(new.email, 'Usuário'), '@', 1);
  end if;
  if char_length(v_name) < 2 then
    v_name := 'Usuário';
  end if;
  insert into public.profiles (id, full_name)
  values (new.id, left(v_name, 80));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Caixinha nova coloca o criador como dono
create or replace function public.add_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger groups_add_owner_member after insert on public.groups
  for each row execute function public.add_owner_member();

-- O dono da caixinha não muda no MVP
create or replace function public.groups_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'O dono da caixinha não pode ser trocado.';
  end if;
  return new;
end;
$$;

create trigger groups_guard before update on public.groups
  for each row execute function public.groups_guard();

-- Depósito: dia não pode ser futuro (horário de Brasília), caixinha arquivada não aceita,
-- e edição não troca caixinha nem autor.
create or replace function public.deposits_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deposited_on > (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'O dia do depósito não pode ser depois de hoje.';
  end if;
  if tg_op = 'UPDATE' then
    if new.group_id is distinct from old.group_id or new.user_id is distinct from old.user_id then
      raise exception 'Não é possível trocar a caixinha nem o autor do depósito.';
    end if;
  end if;
  if exists (
    select 1 from public.groups g where g.id = new.group_id and g.archived_at is not null
  ) then
    raise exception 'Esta caixinha está arquivada e não aceita depósitos.';
  end if;
  return new;
end;
$$;

create trigger deposits_guard before insert or update on public.deposits
  for each row execute function public.deposits_guard();

-- Funções usadas nas políticas (security definer evita recursão no RLS de group_members)
create or replace function public.is_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_owner(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group_id and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

-- Duas pessoas dividem alguma caixinha (para ler o perfil uma da outra)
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
  );
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.add_owner_member() from public, anon, authenticated;
revoke execute on function public.is_member(uuid) from public, anon;
revoke execute on function public.is_owner(uuid) from public, anon;
revoke execute on function public.shares_group_with(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_owner(uuid) to authenticated;
grant execute on function public.shares_group_with(uuid) to authenticated;
