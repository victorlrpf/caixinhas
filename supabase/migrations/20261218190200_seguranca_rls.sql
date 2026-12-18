-- Etapa 4: RLS em todas as tabelas e bucket de fotos de perfil

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.invites enable row level security;
alter table public.deposits enable row level security;

-- Visitantes sem login não acessam nenhuma tabela
revoke all on public.profiles, public.groups, public.group_members, public.invites, public.deposits from anon;

-- profiles
create policy "perfil: ler o próprio ou de quem divide caixinha"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_group_with(id));

create policy "perfil: alterar o próprio"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- groups
create policy "caixinha: membros leem"
  on public.groups for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_member(id));

create policy "caixinha: usuário cria como dono"
  on public.groups for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "caixinha: dono altera"
  on public.groups for update to authenticated
  using (public.is_owner(id))
  with check (public.is_owner(id));

create policy "caixinha: dono exclui"
  on public.groups for delete to authenticated
  using (public.is_owner(id));

-- group_members (entrada só pelo gatilho e por join_group_by_code)
create policy "membros: membros da mesma caixinha leem"
  on public.group_members for select to authenticated
  using (public.is_member(group_id));

create policy "membros: dono remove participante ou participante sai"
  on public.group_members for delete to authenticated
  using (
    role <> 'owner'
    and (user_id = (select auth.uid()) or public.is_owner(group_id))
  );

-- invites
create policy "convites: dono lê"
  on public.invites for select to authenticated
  using (public.is_owner(group_id));

create policy "convites: dono cria"
  on public.invites for insert to authenticated
  with check (public.is_owner(group_id) and created_by = (select auth.uid()));

create policy "convites: dono revoga"
  on public.invites for update to authenticated
  using (public.is_owner(group_id))
  with check (public.is_owner(group_id));

create policy "convites: dono apaga"
  on public.invites for delete to authenticated
  using (public.is_owner(group_id));

-- deposits
create policy "depósitos: membros leem"
  on public.deposits for select to authenticated
  using (public.is_member(group_id));

create policy "depósitos: membro registra em seu nome"
  on public.deposits for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_member(group_id));

create policy "depósitos: autor edita"
  on public.deposits for update to authenticated
  using (user_id = (select auth.uid()) and public.is_member(group_id))
  with check (user_id = (select auth.uid()) and public.is_member(group_id));

create policy "depósitos: autor ou dono apaga"
  on public.deposits for delete to authenticated
  using (
    (user_id = (select auth.uid()) and public.is_member(group_id))
    or public.is_owner(group_id)
  );

-- Storage: fotos de perfil em avatars/{user_id}/avatar.{ext}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars: usuário lê a própria pasta"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: usuário sobe na própria pasta"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: usuário troca na própria pasta"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: usuário apaga na própria pasta"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
