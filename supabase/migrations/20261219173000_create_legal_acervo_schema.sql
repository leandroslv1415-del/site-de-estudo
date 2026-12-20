-- Fase E.2: Modelagem inicial do banco legislativo (PostgreSQL / Supabase)
-- Nao aplicar automaticamente sem aprovacao (Fase E.3).

create table if not exists public.legal_norms (
  id uuid primary key default gen_random_uuid(),
  canonical_slug text not null unique,
  species text not null,
  number text,
  year integer,
  jurisdiction text not null default 'desconhecida',
  authority text,
  title text not null,
  popular_name text,
  ementa text,
  official_identifiers jsonb not null default '{}'::jsonb,
  publication_date date,
  effectiveness_start_date date,
  effects_start_date date,
  validation_status text not null default 'unverified_against_official_sources',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.legal_norm_occurrences (
  id uuid primary key default gen_random_uuid(),
  norm_id uuid not null references public.legal_norms(id) on delete cascade,
  occurrence_id text not null unique,
  provisional_norm_id text not null,
  source_sha256 text not null,
  start_page integer not null,
  end_page integer not null,
  identification_status text not null,
  extraction_completeness text not null,
  validation_status text not null default 'unverified_against_official_sources',
  fragments_count integer not null default 0,
  devices_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.legal_devices (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references public.legal_norm_occurrences(id) on delete cascade,
  source_device_id text not null,
  official_device_id text,
  parent_id uuid references public.legal_devices(id) on delete cascade,
  device_type text not null,
  label text not null,
  device_order integer not null,
  created_at timestamptz not null default now(),
  constraint legal_devices_occurrence_source_unique unique (occurrence_id, source_device_id)
);

create table if not exists public.legal_device_versions (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.legal_devices(id) on delete cascade,
  version_kind text not null check (
    version_kind in (
      'source_unverified',
      'official_current',
      'official_previous',
      'official_future'
    )
  ),
  text_content text not null,
  source_legal_state text not null default 'nao_indicado',
  validation_status text not null default 'unverified_against_official_sources',
  modifying_act_ref text,
  publication_date date,
  effectiveness_date date,
  effects_date date,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.official_sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  base_url text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  run_type text not null check (run_type in ('initial_import', 'official_sync', 'audit_reprocess')),
  status text not null check (status in ('running', 'completed', 'failed', 'partial')),
  source_sha256 text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  metrics jsonb not null default '{}'::jsonb
);

create table if not exists public.legal_audit_items (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.ingestion_runs(id) on delete set null,
  occurrence_id uuid references public.legal_norm_occurrences(id) on delete cascade,
  device_id uuid references public.legal_devices(id) on delete cascade,
  category text not null,
  severity text not null default 'info',
  details jsonb not null default '{}'::jsonb,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indices principais
create index if not exists idx_legal_norm_occurrences_norm_id on public.legal_norm_occurrences(norm_id);
create index if not exists idx_legal_devices_occurrence_order on public.legal_devices(occurrence_id, device_order);
create index if not exists idx_legal_devices_parent_id on public.legal_devices(parent_id);
create index if not exists idx_legal_device_versions_device_id on public.legal_device_versions(device_id);
create index if not exists idx_legal_audit_items_category_resolved on public.legal_audit_items(category, resolved);

-- Seguranca: RLS obrigatorio e privilegios minimos
alter table public.legal_norms enable row level security;
alter table public.legal_norm_occurrences enable row level security;
alter table public.legal_devices enable row level security;
alter table public.legal_device_versions enable row level security;
alter table public.official_sources enable row level security;
alter table public.ingestion_runs enable row level security;
alter table public.legal_audit_items enable row level security;

revoke all on public.legal_norms from public, anon, authenticated;
revoke all on public.legal_norm_occurrences from public, anon, authenticated;
revoke all on public.legal_devices from public, anon, authenticated;
revoke all on public.legal_device_versions from public, anon, authenticated;
revoke all on public.official_sources from public, anon, authenticated;
revoke all on public.ingestion_runs from public, anon, authenticated;
revoke all on public.legal_audit_items from public, anon, authenticated;

grant select on public.legal_norms to anon, authenticated;
grant select on public.legal_norm_occurrences to anon, authenticated;
grant select on public.legal_devices to anon, authenticated;
grant select on public.legal_device_versions to anon, authenticated;
grant select on public.official_sources to anon, authenticated;

create policy "Public read legal_norms" on public.legal_norms for select to anon, authenticated using (true);
create policy "Public read legal_norm_occurrences" on public.legal_norm_occurrences for select to anon, authenticated using (true);
create policy "Public read legal_devices" on public.legal_devices for select to anon, authenticated using (true);
create policy "Public read legal_device_versions" on public.legal_device_versions for select to anon, authenticated using (true);
create policy "Public read official_sources" on public.official_sources for select to anon, authenticated using (true);
