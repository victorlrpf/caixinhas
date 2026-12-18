-- Etapa 2: tabelas, chaves, checagens e índices
-- Valores em centavos (bigint). Datas de depósito em date (dia no horário de Brasília).

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text check (description is null or char_length(description) <= 280),
  goal_cents bigint not null check (goal_cents > 0),
  target_date date,
  emoji text not null default '🐷' check (char_length(emoji) <= 16),
  color text not null default 'emerald'
    check (color in ('emerald', 'sky', 'violet', 'rose', 'amber', 'teal', 'indigo', 'slate')),
  owner_id uuid not null references public.profiles (id),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index groups_owner_id_idx on public.groups (owner_id);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_id_idx on public.group_members (user_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_by uuid not null references public.profiles (id),
  expires_at timestamptz default (now() + interval '7 days'),
  max_uses int check (max_uses is null or max_uses > 0),
  uses int not null default 0 check (uses >= 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index invites_group_id_idx on public.invites (group_id);
create index invites_created_by_idx on public.invites (created_by);

create table public.deposits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  amount_cents bigint not null check (amount_cents > 0),
  institution text not null check (char_length(btrim(institution)) between 1 and 60),
  deposited_on date not null,
  note text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index deposits_group_day_idx on public.deposits (group_id, deposited_on desc);
create index deposits_user_id_idx on public.deposits (user_id);
