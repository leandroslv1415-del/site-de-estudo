-- Fase 1 (Estudo Ativo): Estrutura pessoal do estudante com RLS estrita
-- Preserva integralmente o acervo jurídico e utiliza public.set_updated_at() existente.

-- 1. Favoritos de normas (chave composta evita id redundante e duplicidades)
create table if not exists public.user_favorite_norms (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  norm_id uuid not null references public.legal_norms(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (user_id, norm_id)
);

create index if not exists idx_user_favorite_norms_user_created
  on public.user_favorite_norms (user_id, created_at desc);
create index if not exists idx_user_favorite_norms_norm_id
  on public.user_favorite_norms (norm_id);

-- 2. Anotações por dispositivo (v1: uma nota em texto simples por usuário/dispositivo)
create table if not exists public.user_device_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  device_id uuid not null references public.legal_devices(id) on delete restrict,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_device_notes_unique unique (user_id, device_id)
);

create index if not exists idx_user_device_notes_user_created
  on public.user_device_notes (user_id, created_at desc);
create index if not exists idx_user_device_notes_device_id
  on public.user_device_notes (device_id);

create trigger trg_user_device_notes_updated_at
  before update on public.user_device_notes
  for each row execute function public.set_updated_at();

-- 3. Grifos por dispositivo e versão textual (ancoragem por texto + offsets + contexto)
create table if not exists public.user_device_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  device_id uuid not null references public.legal_devices(id) on delete restrict,
  device_version_id uuid references public.legal_device_versions(id) on delete restrict,
  selected_text text not null check (char_length(trim(selected_text)) >= 1 and char_length(selected_text) <= 4000),
  start_offset integer not null check (start_offset >= 0),
  end_offset integer not null check (end_offset > start_offset),
  prefix_text text not null default '' check (char_length(prefix_text) <= 120),
  suffix_text text not null default '' check (char_length(suffix_text) <= 120),
  color text not null default 'yellow' check (color in ('yellow', 'green', 'blue', 'pink', 'purple')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_device_highlights_user_created
  on public.user_device_highlights (user_id, created_at desc);
create index if not exists idx_user_device_highlights_device_id
  on public.user_device_highlights (device_id);

create trigger trg_user_device_highlights_updated_at
  before update on public.user_device_highlights
  for each row execute function public.set_updated_at();

-- RLS e privilégios mínimos
alter table public.user_favorite_norms enable row level security;
alter table public.user_device_notes enable row level security;
alter table public.user_device_highlights enable row level security;

revoke all on public.user_favorite_norms from public, anon, authenticated;
revoke all on public.user_device_notes from public, anon, authenticated;
revoke all on public.user_device_highlights from public, anon, authenticated;

grant select, insert, delete on public.user_favorite_norms to authenticated;
grant select, insert, update, delete on public.user_device_notes to authenticated;
grant select, insert, update, delete on public.user_device_highlights to authenticated;

create policy "Users manage own favorite norms select"
  on public.user_favorite_norms for select to authenticated
  using (auth.uid() = user_id);
create policy "Users manage own favorite norms insert"
  on public.user_favorite_norms for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users manage own favorite norms delete"
  on public.user_favorite_norms for delete to authenticated
  using (auth.uid() = user_id);

create policy "Users manage own device notes select"
  on public.user_device_notes for select to authenticated
  using (auth.uid() = user_id);
create policy "Users manage own device notes insert"
  on public.user_device_notes for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users manage own device notes update"
  on public.user_device_notes for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "Users manage own device notes delete"
  on public.user_device_notes for delete to authenticated
  using (auth.uid() = user_id);

create policy "Users manage own device highlights select"
  on public.user_device_highlights for select to authenticated
  using (auth.uid() = user_id);
create policy "Users manage own device highlights insert"
  on public.user_device_highlights for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users manage own device highlights update"
  on public.user_device_highlights for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "Users manage own device highlights delete"
  on public.user_device_highlights for delete to authenticated
  using (auth.uid() = user_id);

grant all on public.user_favorite_norms, public.user_device_notes, public.user_device_highlights to service_role;
