-- Fase 3: Camada editorial e didática do Vade Mecum
-- Preserva integralmente legal_norms, legal_norm_occurrences, legal_devices e legal_device_versions.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.normalize_legal_search(input_text text)
returns text
language sql
stable
as $$
  select trim(
    regexp_replace(
      regexp_replace(
        extensions.unaccent(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                regexp_replace(
                  lower(coalesce(input_text, '')),
                  '\mn[úu]meros?\s+(?=\d)', '', 'g'
                ),
                '\mn[º°]\s*', '', 'g'
              ),
              '\mn\.\s*(?=\d|\s|$)', '', 'g'
            ),
            '\mn\s+(?=\d)', '', 'g'
          )
        ),
        '(?<=\d)\.(?=\d)', '', 'g'
      ),
      '[^a-z0-9]+', ' ', 'g'
    )
  );
$$;

create or replace function public.build_norm_search_text(
  p_title text,
  p_ementa text,
  p_species text,
  p_number text,
  p_year integer,
  p_canonical_slug text,
  p_friendly_name text,
  p_short_code text,
  p_curation_status text
)
returns text
language sql
stable
as $$
  select public.normalize_legal_search(
    concat_ws(
      ' ',
      p_title,
      p_ementa,
      p_species,
      p_number,
      p_year::text,
      p_canonical_slug,
      case when p_curation_status = 'reviewed' then p_friendly_name else null end,
      case when p_curation_status = 'reviewed' then p_short_code else null end
    )
  );
$$;

create table if not exists public.legal_didactic_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.legal_areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  parent_id uuid references public.legal_areas(id) on delete restrict,
  display_order integer not null default 0,
  is_active boolean not null default true,
  is_featured_home boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_areas_no_self_parent check (parent_id is null or parent_id <> id)
);

create or replace function public.check_legal_area_depth()
returns trigger
language plpgsql
as $$
declare
  parent_of_parent uuid;
  has_children boolean;
begin
  if new.parent_id is not null then
    select parent_id into parent_of_parent
    from public.legal_areas
    where id = new.parent_id;

    if parent_of_parent is not null then
      raise exception 'Profundidade máxima de legal_areas é 2 (Área -> Subárea).';
    end if;

    select exists(
      select 1 from public.legal_areas where parent_id = new.id
    ) into has_children;

    if has_children then
      raise exception 'Área que possui subáreas não pode se tornar subárea.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_legal_areas_depth
  before insert or update of parent_id on public.legal_areas
  for each row execute function public.check_legal_area_depth();

create table if not exists public.legal_norm_editorial (
  norm_id uuid primary key references public.legal_norms(id) on delete cascade,
  friendly_name text,
  short_code text,
  didactic_category_id uuid references public.legal_didactic_categories(id) on delete set null,
  curation_status text not null default 'pending'
    check (curation_status in ('pending', 'in_review', 'reviewed')),
  curation_origin text not null default 'manual_curation',
  justification text,
  evidence_note text,
  search_text text not null default '',
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.trg_editorial_refresh_search_text()
returns trigger
language plpgsql
as $$
declare
  v_norm record;
begin
  select title, ementa, species, number, year, canonical_slug
  into v_norm
  from public.legal_norms
  where id = new.norm_id;

  new.search_text = public.build_norm_search_text(
    v_norm.title,
    v_norm.ementa,
    v_norm.species,
    v_norm.number,
    v_norm.year,
    v_norm.canonical_slug,
    new.friendly_name,
    new.short_code,
    new.curation_status
  );
  return new;
end;
$$;

create trigger trg_legal_norm_editorial_search_text
  before insert or update of friendly_name, short_code, curation_status
  on public.legal_norm_editorial
  for each row execute function public.trg_editorial_refresh_search_text();

create or replace function public.trg_legal_norms_sync_search_text()
returns trigger
language plpgsql
as $$
begin
  insert into public.legal_norm_editorial (norm_id, search_text)
  values (
    new.id,
    public.build_norm_search_text(
      new.title,
      new.ementa,
      new.species,
      new.number,
      new.year,
      new.canonical_slug,
      null,
      null,
      'pending'
    )
  )
  on conflict (norm_id) do update
  set search_text = public.build_norm_search_text(
    new.title,
    new.ementa,
    new.species,
    new.number,
    new.year,
    new.canonical_slug,
    public.legal_norm_editorial.friendly_name,
    public.legal_norm_editorial.short_code,
    public.legal_norm_editorial.curation_status
  );
  return new;
end;
$$;

create trigger trg_legal_norms_sync_search_text
  after insert or update of title, ementa, species, number, year, canonical_slug
  on public.legal_norms
  for each row execute function public.trg_legal_norms_sync_search_text();

create table if not exists public.legal_norm_areas (
  id uuid primary key default gen_random_uuid(),
  norm_id uuid not null references public.legal_norms(id) on delete cascade,
  area_id uuid not null references public.legal_areas(id) on delete restrict,
  is_primary boolean not null default false,
  relevance text not null check (relevance in ('essential', 'important', 'complementary')),
  is_base_norm boolean not null default false,
  editorial_order integer not null default 100,
  justification text,
  curation_status text not null default 'pending'
    check (curation_status in ('pending', 'in_review', 'reviewed')),
  curation_origin text not null default 'manual_curation',
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_norm_areas_unique unique (norm_id, area_id),
  constraint legal_norm_areas_base_requires_essential check (not is_base_norm or relevance = 'essential')
);

create unique index if not exists uq_legal_norm_areas_one_primary
  on public.legal_norm_areas (norm_id)
  where (is_primary = true);

create table if not exists public.legal_norm_aliases (
  id uuid primary key default gen_random_uuid(),
  norm_id uuid not null references public.legal_norms(id) on delete cascade,
  alias_text text not null,
  normalized_text text not null default '',
  alias_type text not null check (alias_type in ('acronym', 'popular_name', 'historical_name', 'alternative_term')),
  priority integer not null default 10,
  is_active boolean not null default true,
  curation_origin text not null default 'manual_curation',
  curation_status text not null default 'pending'
    check (curation_status in ('pending', 'in_review', 'reviewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_norm_aliases_norm_unique unique (norm_id, normalized_text)
);

create or replace function public.trg_legal_norm_aliases_normalize()
returns trigger
language plpgsql
as $$
begin
  new.normalized_text = public.normalize_legal_search(new.alias_text);
  return new;
end;
$$;

create trigger trg_legal_norm_aliases_normalize
  before insert or update of alias_text
  on public.legal_norm_aliases
  for each row execute function public.trg_legal_norm_aliases_normalize();

create table if not exists public.legal_norm_relations (
  id uuid primary key default gen_random_uuid(),
  source_norm_id uuid not null references public.legal_norms(id) on delete cascade,
  target_norm_id uuid not null references public.legal_norms(id) on delete cascade,
  relation_type text not null check (relation_type in ('related_to', 'specializes', 'regulates', 'amends')),
  nature text not null check (nature in ('didactic', 'legal')),
  priority integer not null default 10,
  justification text,
  evidence text,
  source_ref text,
  curation_status text not null default 'pending'
    check (curation_status in ('pending', 'in_review', 'reviewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_norm_relations_no_self check (source_norm_id <> target_norm_id),
  constraint legal_norm_relations_symmetry_order check (relation_type <> 'related_to' or source_norm_id < target_norm_id),
  constraint legal_norm_relations_nature_match check (
    (relation_type in ('related_to', 'specializes') and nature = 'didactic')
    or (relation_type in ('regulates', 'amends') and nature = 'legal' and evidence is not null)
  ),
  constraint legal_norm_relations_unique unique (source_norm_id, target_norm_id, relation_type)
);

create table if not exists public.legal_editorial_highlights (
  id uuid primary key default gen_random_uuid(),
  context_code text not null,
  norm_id uuid not null references public.legal_norms(id) on delete cascade,
  position integer not null,
  is_active boolean not null default true,
  curation_status text not null default 'pending'
    check (curation_status in ('pending', 'in_review', 'reviewed')),
  justification text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_editorial_highlights_ctx_norm_unique unique (context_code, norm_id)
);

create unique index if not exists uq_legal_editorial_highlights_ctx_pos
  on public.legal_editorial_highlights (context_code, position)
  where (is_active = true);

-- Triggers de updated_at
create trigger trg_legal_didactic_categories_updated_at
  before update on public.legal_didactic_categories
  for each row execute function public.set_updated_at();
create trigger trg_legal_areas_updated_at
  before update on public.legal_areas
  for each row execute function public.set_updated_at();
create trigger trg_legal_norm_editorial_updated_at
  before update on public.legal_norm_editorial
  for each row execute function public.set_updated_at();
create trigger trg_legal_norm_areas_updated_at
  before update on public.legal_norm_areas
  for each row execute function public.set_updated_at();
create trigger trg_legal_norm_aliases_updated_at
  before update on public.legal_norm_aliases
  for each row execute function public.set_updated_at();
create trigger trg_legal_norm_relations_updated_at
  before update on public.legal_norm_relations
  for each row execute function public.set_updated_at();
create trigger trg_legal_editorial_highlights_updated_at
  before update on public.legal_editorial_highlights
  for each row execute function public.set_updated_at();

-- Índices
create index if not exists idx_legal_norm_editorial_search_trgm
  on public.legal_norm_editorial using gin (search_text extensions.gin_trgm_ops);
create index if not exists idx_legal_norm_aliases_norm_trgm
  on public.legal_norm_aliases using gin (normalized_text extensions.gin_trgm_ops);
create index if not exists idx_legal_norm_areas_area_rel
  on public.legal_norm_areas (area_id, relevance, editorial_order);
create index if not exists idx_legal_norm_relations_source
  on public.legal_norm_relations (source_norm_id);
create index if not exists idx_legal_norm_relations_target
  on public.legal_norm_relations (target_norm_id);

-- RLS e privilégios mínimos
alter table public.legal_didactic_categories enable row level security;
alter table public.legal_areas enable row level security;
alter table public.legal_norm_editorial enable row level security;
alter table public.legal_norm_areas enable row level security;
alter table public.legal_norm_aliases enable row level security;
alter table public.legal_norm_relations enable row level security;
alter table public.legal_editorial_highlights enable row level security;

revoke all on public.legal_didactic_categories from public, anon, authenticated;
revoke all on public.legal_areas from public, anon, authenticated;
revoke all on public.legal_norm_editorial from public, anon, authenticated;
revoke all on public.legal_norm_areas from public, anon, authenticated;
revoke all on public.legal_norm_aliases from public, anon, authenticated;
revoke all on public.legal_norm_relations from public, anon, authenticated;
revoke all on public.legal_editorial_highlights from public, anon, authenticated;

grant select on public.legal_didactic_categories to anon, authenticated;
grant select on public.legal_areas to anon, authenticated;
grant select (norm_id, friendly_name, short_code, didactic_category_id, curation_status, reviewed_at)
  on public.legal_norm_editorial to anon, authenticated;
grant select (id, norm_id, area_id, is_primary, relevance, is_base_norm, editorial_order)
  on public.legal_norm_areas to anon, authenticated;
grant select (id, norm_id, alias_text, normalized_text, alias_type, priority)
  on public.legal_norm_aliases to anon, authenticated;
grant select (id, source_norm_id, target_norm_id, relation_type, nature, priority, evidence)
  on public.legal_norm_relations to anon, authenticated;
grant select (id, context_code, norm_id, position, starts_at, ends_at)
  on public.legal_editorial_highlights to anon, authenticated;

create policy "Public read active categories"
  on public.legal_didactic_categories
  for select to anon, authenticated
  using (is_active = true);

create policy "Public read active areas"
  on public.legal_areas
  for select to anon, authenticated
  using (is_active = true);

create policy "Public read reviewed editorial"
  on public.legal_norm_editorial
  for select to anon, authenticated
  using (curation_status = 'reviewed');

create policy "Public read reviewed norm areas"
  on public.legal_norm_areas
  for select to anon, authenticated
  using (curation_status = 'reviewed');

create policy "Public read reviewed aliases"
  on public.legal_norm_aliases
  for select to anon, authenticated
  using (curation_status = 'reviewed' and is_active = true);

create policy "Public read reviewed relations"
  on public.legal_norm_relations
  for select to anon, authenticated
  using (curation_status = 'reviewed');

create policy "Public read reviewed active highlights"
  on public.legal_editorial_highlights
  for select to anon, authenticated
  using (
    curation_status = 'reviewed'
    and is_active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

grant all on public.legal_didactic_categories, public.legal_areas, public.legal_norm_editorial,
  public.legal_norm_areas, public.legal_norm_aliases, public.legal_norm_relations,
  public.legal_editorial_highlights to service_role;

-- RPC pública de busca segura
create or replace function public.search_legal_norms(
  p_query text,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (norm_id uuid, similarity_score real)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  with q as (
    select public.normalize_legal_search(p_query) as term
  )
  select
    n.id as norm_id,
    greatest(
      extensions.similarity(e.search_text, q.term),
      coalesce((
        select max(extensions.similarity(a.normalized_text, q.term))
        from public.legal_norm_aliases a
        where a.norm_id = n.id
          and a.curation_status = 'reviewed'
          and a.is_active = true
      ), 0::real)
    ) as similarity_score
  from public.legal_norms n
  join public.legal_norm_editorial e on e.norm_id = n.id
  cross join q
  where q.term = ''
     or e.search_text ilike '%' || q.term || '%'
     or e.search_text % q.term
     or exists (
       select 1
       from public.legal_norm_aliases a
       where a.norm_id = n.id
         and a.curation_status = 'reviewed'
         and a.is_active = true
         and (a.normalized_text ilike '%' || q.term || '%' or a.normalized_text % q.term)
     )
  order by similarity_score desc, n.year desc nulls last, n.title asc
  limit least(greatest(p_limit, 1), 60)
  offset greatest(p_offset, 0);
$$;

revoke all on function public.search_legal_norms(text, integer, integer) from public;
grant execute on function public.search_legal_norms(text, integer, integer) to anon, authenticated;
