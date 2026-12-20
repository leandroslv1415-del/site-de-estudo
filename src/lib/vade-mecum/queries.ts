import "server-only";

import { createPublicSupabaseClient } from "@/lib/supabase/public";
import {
  parseLegalQuery,
  scoreLegalSearchCandidate,
} from "@/lib/vade-mecum/search";
import {
  mapNormRelations,
  type NormRelationItem,
  type RawNormRelationRow,
} from "@/lib/vade-mecum/relations";

export const CATALOG_SPECIES = [
  "Constituição Federal",
  "ADCT",
  "Emenda Constitucional",
  "Lei Complementar",
  "Lei",
  "Decreto-Lei",
  "Decreto",
  "Medida Provisória",
  "Resolução",
  "Portaria",
  "Portaria Conjunta",
  "Instrução Normativa",
  "Ato normativo",
  "Convenção",
] as const;

export interface OfficialIdentifiersJson {
  urn_lexml?: string | null;
  senado?: {
    source_code?: string;
    source_id?: string;
    norma_nome?: string;
    url_documento?: string | null;
    data_assinatura?: string | null;
    publicacoes_dou?: Array<{
      id?: string;
      tipo?: string;
      fonte?: string;
      data?: string | null;
      urlPubOficial?: string | null;
    }>;
  };
}

export interface EditorialSummary {
  friendly_name: string | null;
  short_code: string | null;
  didactic_category_id: string | null;
  category_slug: string | null;
  category_name: string | null;
}

export interface CatalogNormItem {
  id: string;
  canonical_slug: string;
  species: string;
  number: string | null;
  year: number | null;
  title: string;
  popular_name: string | null;
  ementa: string | null;
  publication_date: string | null;
  validation_status: string;
  official_identifiers: OfficialIdentifiersJson;
  editorial?: EditorialSummary | null;
}

export interface CatalogQueryParams {
  q?: string;
  area?: string;
  category?: string;
  species?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CatalogQueryResult {
  items: CatalogNormItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface HighlightItem {
  position: number;
  norm: CatalogNormItem;
}

export interface LegalAreaItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  display_order: number;
  is_featured_home: boolean;
}

export interface DidacticCategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  display_order: number;
}

export interface AreaNormEntry {
  norm: CatalogNormItem;
  is_primary: boolean;
  relevance: "essential" | "important" | "complementary";
  is_base_norm: boolean;
  editorial_order: number;
}

export interface AreaDetailResult {
  area: LegalAreaItem;
  subareas: LegalAreaItem[];
  activeSubarea: LegalAreaItem | null;
  baseNorms: AreaNormEntry[];
  essentialNorms: AreaNormEntry[];
  importantNorms: AreaNormEntry[];
  complementaryNorms: AreaNormEntry[];
}

export interface NormOccurrenceItem {
  id: string;
  occurrence_id: string;
  provisional_norm_id: string;
  start_page: number;
  end_page: number;
  identification_status: string;
  extraction_completeness: string;
  validation_status: string;
  devices_count: number;
}

export interface NormDeviceItem {
  id: string;
  device_version_id: string | null;
  source_device_id: string;
  parent_id: string | null;
  device_type: string;
  label: string;
  device_order: number;
  text_content: string;
  version_kind: string;
  validation_status: string;
  source_legal_state: string;
}

export interface NormDetailResult {
  norm: CatalogNormItem;
  occurrences: NormOccurrenceItem[];
  activeOccurrence: NormOccurrenceItem | null;
  devices: NormDeviceItem[];
  relations: NormRelationItem[];
}

const NORM_SELECT =
  "id, canonical_slug, species, number, year, title, popular_name, ementa, publication_date, validation_status, official_identifiers";

async function attachEditorialToNorms(
  norms: CatalogNormItem[],
): Promise<CatalogNormItem[]> {
  if (!norms.length) return norms;
  const supabase = createPublicSupabaseClient();
  const ids = norms.map((n) => n.id);

  const [{ data: edRows }, { data: catRows }] = await Promise.all([
    supabase
      .from("legal_norm_editorial")
      .select("norm_id, friendly_name, short_code, didactic_category_id")
      .in("norm_id", ids),
    supabase
      .from("legal_didactic_categories")
      .select("id, slug, name")
      .order("display_order", { ascending: true }),
  ]);

  const catMap = new Map(
    (catRows ?? []).map((c) => [c.id, { slug: c.slug, name: c.name }]),
  );
  const edMap = new Map<string, EditorialSummary>();

  for (const ed of edRows ?? []) {
    const cat = ed.didactic_category_id
      ? catMap.get(ed.didactic_category_id)
      : undefined;
    edMap.set(ed.norm_id, {
      friendly_name: ed.friendly_name ?? null,
      short_code: ed.short_code ?? null,
      didactic_category_id: ed.didactic_category_id ?? null,
      category_slug: cat?.slug ?? null,
      category_name: cat?.name ?? null,
    });
  }

  return norms.map((n) => ({
    ...n,
    editorial: edMap.get(n.id) ?? null,
  }));
}

export async function fetchHomeHubData() {
  const supabase = createPublicSupabaseClient();

  const [{ data: hlRows }, { data: areaRows }] = await Promise.all([
    supabase
      .from("legal_editorial_highlights")
      .select("position, norm_id")
      .eq("context_code", "home_vade_mecum")
      .order("position", { ascending: true }),
    supabase
      .from("legal_areas")
      .select("id, slug, name, description, parent_id, display_order, is_featured_home")
      .is("parent_id", null)
      .order("display_order", { ascending: true }),
  ]);

  const hlIds = (hlRows ?? []).map((h) => h.norm_id);
  let highlights: HighlightItem[] = [];

  if (hlIds.length) {
    const { data: normRows } = await supabase
      .from("legal_norms")
      .select(NORM_SELECT)
      .in("id", hlIds);
    const enriched = await attachEditorialToNorms(
      (normRows ?? []) as CatalogNormItem[],
    );
    const byId = new Map(enriched.map((n) => [n.id, n]));
    highlights = (hlRows ?? [])
      .map((h) => {
        const norm = byId.get(h.norm_id);
        return norm ? { position: h.position, norm } : null;
      })
      .filter((x): x is HighlightItem => x !== null);
  }

  const allMainAreas = (areaRows ?? []) as LegalAreaItem[];
  const featuredAreas = allMainAreas.filter((a) => a.is_featured_home).slice(0, 8);

  return {
    highlights,
    featuredAreas,
    totalMainAreas: allMainAreas.length,
  };
}

export async function fetchAllMainAreas(): Promise<LegalAreaItem[]> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("legal_areas")
    .select("id, slug, name, description, parent_id, display_order, is_featured_home")
    .is("parent_id", null)
    .order("display_order", { ascending: true });
  if (error) throw new Error(`Erro ao carregar áreas: ${error.message}`);
  return (data ?? []) as LegalAreaItem[];
}

export async function fetchDidacticCategories(): Promise<DidacticCategoryItem[]> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("legal_didactic_categories")
    .select("id, slug, name, description, display_order")
    .order("display_order", { ascending: true });
  if (error) throw new Error(`Erro ao carregar categorias: ${error.message}`);
  return (data ?? []) as DidacticCategoryItem[];
}

export async function fetchAreaDetail(
  areaSlug: string,
  subareaSlug?: string,
): Promise<AreaDetailResult | null> {
  const supabase = createPublicSupabaseClient();

  const { data: areaData, error: areaErr } = await supabase
    .from("legal_areas")
    .select("id, slug, name, description, parent_id, display_order, is_featured_home")
    .eq("slug", areaSlug)
    .is("parent_id", null)
    .maybeSingle();

  if (areaErr) throw new Error(`Erro ao carregar área: ${areaErr.message}`);
  if (!areaData) return null;

  const area = areaData as LegalAreaItem;

  const { data: subRows } = await supabase
    .from("legal_areas")
    .select("id, slug, name, description, parent_id, display_order, is_featured_home")
    .eq("parent_id", area.id)
    .order("display_order", { ascending: true });

  const subareas = (subRows ?? []) as LegalAreaItem[];
  const activeSubarea = subareaSlug
    ? subareas.find((s) => s.slug === subareaSlug) ?? null
    : null;

  const targetAreaIds = activeSubarea
    ? [activeSubarea.id]
    : [area.id, ...subareas.map((s) => s.id)];

  const { data: naRows, error: naErr } = await supabase
    .from("legal_norm_areas")
    .select("norm_id, area_id, is_primary, relevance, is_base_norm, editorial_order")
    .in("area_id", targetAreaIds);

  if (naErr) throw new Error(`Erro ao carregar normas da área: ${naErr.message}`);

  const relRank: Record<string, number> = {
    essential: 1,
    important: 2,
    complementary: 3,
  };

  // Deduplica quando norma aparece na área e em subárea ao mesmo tempo
  const dedupMap = new Map<
    string,
    {
      norm_id: string;
      is_primary: boolean;
      relevance: "essential" | "important" | "complementary";
      is_base_norm: boolean;
      editorial_order: number;
    }
  >();

  for (const row of naRows ?? []) {
    const existing = dedupMap.get(row.norm_id);
    const rel = row.relevance as "essential" | "important" | "complementary";
    if (
      !existing ||
      (row.is_base_norm && !existing.is_base_norm) ||
      relRank[rel] < relRank[existing.relevance] ||
      (relRank[rel] === relRank[existing.relevance] &&
        row.editorial_order < existing.editorial_order)
    ) {
      dedupMap.set(row.norm_id, {
        norm_id: row.norm_id,
        is_primary: Boolean(row.is_primary),
        relevance: rel,
        is_base_norm: Boolean(row.is_base_norm),
        editorial_order: row.editorial_order,
      });
    }
  }

  const normIds = Array.from(dedupMap.keys());
  let entries: AreaNormEntry[] = [];

  if (normIds.length) {
    const { data: normRows } = await supabase
      .from("legal_norms")
      .select(NORM_SELECT)
      .in("id", normIds);
    const enriched = await attachEditorialToNorms(
      (normRows ?? []) as CatalogNormItem[],
    );
    const byId = new Map(enriched.map((n) => [n.id, n]));

    entries = Array.from(dedupMap.values())
      .map((item) => {
        const norm = byId.get(item.norm_id);
        return norm
          ? {
              norm,
              is_primary: item.is_primary,
              relevance: item.relevance,
              is_base_norm: item.is_base_norm,
              editorial_order: item.editorial_order,
            }
          : null;
      })
      .filter((x): x is AreaNormEntry => x !== null)
      .sort((a, b) => {
        if (a.is_base_norm !== b.is_base_norm) return a.is_base_norm ? -1 : 1;
        if (relRank[a.relevance] !== relRank[b.relevance]) {
          return relRank[a.relevance] - relRank[b.relevance];
        }
        if (a.editorial_order !== b.editorial_order) {
          return a.editorial_order - b.editorial_order;
        }
        const nameA = a.norm.editorial?.friendly_name || a.norm.title;
        const nameB = b.norm.editorial?.friendly_name || b.norm.title;
        return nameA.localeCompare(nameB, "pt-BR");
      });
  }

  return {
    area,
    subareas,
    activeSubarea,
    baseNorms: entries.filter((e) => e.is_base_norm),
    essentialNorms: entries.filter(
      (e) => !e.is_base_norm && e.relevance === "essential",
    ),
    importantNorms: entries.filter(
      (e) => !e.is_base_norm && e.relevance === "important",
    ),
    complementaryNorms: entries.filter(
      (e) => !e.is_base_norm && e.relevance === "complementary",
    ),
  };
}

export async function fetchCollectionDetail(
  collectionSlug: string,
  q?: string,
  page = 1,
) {
  const supabase = createPublicSupabaseClient();

  if (collectionSlug === "constituicao") {
    const [{ data: baseRows }, amendmentsRes] = await Promise.all([
      supabase
        .from("legal_norms")
        .select(NORM_SELECT)
        .in("canonical_slug", ["constituicao-federal-1988", "adct-1988"])
        .order("canonical_slug", { ascending: false }),
      (() => {
        let query = supabase
          .from("legal_norms")
          .select(NORM_SELECT, { count: "exact" })
          .eq("species", "Emenda Constitucional");
        if (q?.trim()) {
          const clean = q.trim().replace(/[,()%*]/g, " ");
          if (/^\d+$/.test(clean)) {
            query = query.or(`number.eq.${clean},year.eq.${clean}`);
          } else {
            query = query.or(`title.ilike.%${clean}%,ementa.ilike.%${clean}%`);
          }
        }
        const pageSize = 24;
        const from = (Math.max(page, 1) - 1) * pageSize;
        return query
          .order("year", { ascending: false, nullsFirst: false })
          .order("title", { ascending: true })
          .range(from, from + pageSize - 1);
      })(),
    ]);

    const mainItems = await attachEditorialToNorms(
      (baseRows ?? []) as CatalogNormItem[],
    );
    const amendments = await attachEditorialToNorms(
      (amendmentsRes.data ?? []) as CatalogNormItem[],
    );
    const totalAmendments = amendmentsRes.count ?? 0;

    return {
      kind: "constituicao" as const,
      title: "Constituição Federal, ADCT e Emendas",
      description:
        "Texto constitucional principal, Ato das Disposições Constitucionais Transitórias e Emendas Constitucionais.",
      mainItems,
      amendments,
      totalAmendments,
      page: Math.max(page, 1),
      totalPages: Math.max(1, Math.ceil(totalAmendments / 24)),
    };
  }

  const categoryMap: Record<
    string,
    { slug: string; title: string; description: string }
  > = {
    codigos: {
      slug: "codigo",
      title: "Códigos",
      description: "Códigos normativos estruturantes do ordenamento brasileiro.",
    },
    estatutos: {
      slug: "estatuto",
      title: "Estatutos",
      description: "Estatutos jurídicos e marcos legais protetivos.",
    },
    consolidacoes: {
      slug: "consolidacao",
      title: "Consolidações",
      description: "Consolidações legislativas de normas por ramo jurídico.",
    },
  };

  const meta = categoryMap[collectionSlug];
  if (!meta) return null;

  const { data: catRow } = await supabase
    .from("legal_didactic_categories")
    .select("id")
    .eq("slug", meta.slug)
    .maybeSingle();

  if (!catRow) return null;

  const { data: edRows } = await supabase
    .from("legal_norm_editorial")
    .select("norm_id")
    .eq("didactic_category_id", catRow.id);

  const normIds = (edRows ?? []).map((r) => r.norm_id);
  let items: CatalogNormItem[] = [];

  if (normIds.length) {
    const { data: normRows } = await supabase
      .from("legal_norms")
      .select(NORM_SELECT)
      .in("id", normIds);
    items = await attachEditorialToNorms((normRows ?? []) as CatalogNormItem[]);
    items.sort((a, b) => {
      const nameA = a.editorial?.friendly_name || a.title;
      const nameB = b.editorial?.friendly_name || b.title;
      return nameA.localeCompare(nameB, "pt-BR");
    });
  }

  return {
    kind: "category" as const,
    title: meta.title,
    description: meta.description,
    items,
  };
}

async function resolveFilteredNormIds(
  areaSlug?: string,
  categorySlug?: string,
): Promise<Set<string> | null> {
  const supabase = createPublicSupabaseClient();
  let allowedIds: Set<string> | null = null;

  if (areaSlug && areaSlug !== "all") {
    const { data: areaRow } = await supabase
      .from("legal_areas")
      .select("id")
      .eq("slug", areaSlug)
      .maybeSingle();

    if (!areaRow) return new Set();

    const { data: subRows } = await supabase
      .from("legal_areas")
      .select("id")
      .eq("parent_id", areaRow.id);

    const areaIds = [areaRow.id, ...(subRows ?? []).map((s) => s.id)];
    const { data: naRows } = await supabase
      .from("legal_norm_areas")
      .select("norm_id")
      .in("area_id", areaIds);

    allowedIds = new Set((naRows ?? []).map((r) => r.norm_id));
  }

  if (categorySlug && categorySlug !== "all") {
    const { data: catRow } = await supabase
      .from("legal_didactic_categories")
      .select("id")
      .eq("slug", categorySlug)
      .maybeSingle();

    if (!catRow) return new Set();

    const { data: edRows } = await supabase
      .from("legal_norm_editorial")
      .select("norm_id")
      .eq("didactic_category_id", catRow.id);

    const catIds = new Set((edRows ?? []).map((r) => r.norm_id));
    allowedIds = allowedIds
      ? new Set([...allowedIds].filter((id) => catIds.has(id)))
      : catIds;
  }

  return allowedIds;
}

export async function fetchCatalogNorms(
  params: CatalogQueryParams,
): Promise<CatalogQueryResult> {
  const supabase = createPublicSupabaseClient();
  const pageSize = Math.min(Math.max(params.pageSize ?? 24, 1), 60);
  const page = Math.max(params.page ?? 1, 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const allowedByEditorialFilter = await resolveFilteredNormIds(
    params.area,
    params.category,
  );
  if (allowedByEditorialFilter && allowedByEditorialFilter.size === 0) {
    return { items: [], totalCount: 0, page, pageSize, totalPages: 1 };
  }

  const parsed = params.q ? parseLegalQuery(params.q) : null;

  // Modo busca inteligente (ranking editorial + jurídico + RPC)
  if (parsed && parsed.expandedQuery) {
    const [rpcRes, exactNumRes, exactCodeRes, exactAliasRes] = await Promise.all([
      supabase.rpc("search_legal_norms", {
        p_query: parsed.expandedQuery,
        p_limit: 60,
        p_offset: 0,
      }),
      parsed.numberToken
        ? (() => {
            let q = supabase
              .from("legal_norms")
              .select("id")
              .eq("number", parsed.numberToken);
            if (parsed.yearToken) q = q.eq("year", parsed.yearToken);
            return q.limit(20);
          })()
        : Promise.resolve({ data: [] as Array<{ id: string }> }),
      supabase
        .from("legal_norm_editorial")
        .select("norm_id")
        .ilike("short_code", parsed.normalized)
        .limit(10),
      supabase
        .from("legal_norm_aliases")
        .select("norm_id, alias_text")
        .ilike("normalized_text", `%${parsed.normalized}%`)
        .limit(20),
    ]);

    const simMap = new Map<string, number>();
    for (const r of rpcRes.data ?? []) {
      simMap.set(r.norm_id, r.similarity_score ?? 0);
    }

    const candidateIds = new Set<string>(simMap.keys());
    for (const r of exactNumRes.data ?? []) candidateIds.add(r.id);
    for (const r of exactCodeRes.data ?? []) candidateIds.add(r.norm_id);
    for (const r of exactAliasRes.data ?? []) candidateIds.add(r.norm_id);

    let filteredIds = Array.from(candidateIds);
    if (allowedByEditorialFilter) {
      filteredIds = filteredIds.filter((id) => allowedByEditorialFilter.has(id));
    }

    if (!filteredIds.length) {
      return { items: [], totalCount: 0, page, pageSize, totalPages: 1 };
    }

    let normQuery = supabase
      .from("legal_norms")
      .select(NORM_SELECT)
      .in("id", filteredIds);

    if (params.species && params.species !== "all") {
      normQuery = normQuery.eq("species", params.species);
    }
    if (
      params.status === "official_metadata_linked" ||
      params.status === "unverified_against_official_sources"
    ) {
      normQuery = normQuery.eq("validation_status", params.status);
    }

    const { data: normRows, error: normErr } = await normQuery;
    if (normErr) {
      throw new Error(`Erro ao carregar resultados da busca: ${normErr.message}`);
    }

    const enriched = await attachEditorialToNorms(
      (normRows ?? []) as CatalogNormItem[],
    );

    const { data: aliasRows } = await supabase
      .from("legal_norm_aliases")
      .select("norm_id, alias_text")
      .in(
        "norm_id",
        enriched.map((n) => n.id),
      );

    const aliasMap = new Map<string, string[]>();
    for (const a of aliasRows ?? []) {
      const list = aliasMap.get(a.norm_id) ?? [];
      list.push(a.alias_text);
      aliasMap.set(a.norm_id, list);
    }

    const ranked = enriched
      .map((item) => ({
        item,
        score: scoreLegalSearchCandidate(
          {
            canonical_slug: item.canonical_slug,
            species: item.species,
            number: item.number,
            year: item.year,
            title: item.title,
            ementa: item.ementa,
            friendly_name: item.editorial?.friendly_name,
            short_code: item.editorial?.short_code,
            aliases: aliasMap.get(item.id) ?? [],
            similarity_score: simMap.get(item.id) ?? 0,
          },
          parsed,
        ),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);

    const totalCount = ranked.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    return {
      items: ranked.slice(from, to + 1),
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  }

  // Modo listagem paginada padrão (sem busca)
  let query = supabase
    .from("legal_norms")
    .select(NORM_SELECT, { count: "exact" });

  if (allowedByEditorialFilter) {
    query = query.in("id", Array.from(allowedByEditorialFilter));
  }
  if (params.species && params.species !== "all") {
    query = query.eq("species", params.species);
  }
  if (
    params.status === "official_metadata_linked" ||
    params.status === "unverified_against_official_sources"
  ) {
    query = query.eq("validation_status", params.status);
  }

  const { data, count, error } = await query
    .order("title", { ascending: true })
    .order("canonical_slug", { ascending: true })
    .range(from, to);

  if (error) {
    throw new Error(`Erro ao consultar catálogo de normas: ${error.message}`);
  }

  const items = await attachEditorialToNorms((data ?? []) as CatalogNormItem[]);
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items,
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function fetchNormDetail(
  slug: string,
  requestedOccurrenceId?: string,
): Promise<NormDetailResult | null> {
  const supabase = createPublicSupabaseClient();

  const { data: normData, error: normError } = await supabase
    .from("legal_norms")
    .select(NORM_SELECT)
    .eq("canonical_slug", slug)
    .maybeSingle();

  if (normError) {
    throw new Error(`Erro ao carregar norma: ${normError.message}`);
  }
  if (!normData) {
    return null;
  }

  const [
    [enrichedNorm],
    { data: occData, error: occError },
    { data: relRows },
  ] = await Promise.all([
    attachEditorialToNorms([normData as CatalogNormItem]),
    supabase
      .from("legal_norm_occurrences")
      .select(
        "id, occurrence_id, provisional_norm_id, start_page, end_page, identification_status, extraction_completeness, validation_status, devices_count",
      )
      .eq("norm_id", normData.id)
      .order("occurrence_id", { ascending: true }),
    supabase
      .from("legal_norm_relations")
      .select(
        "id, source_norm_id, target_norm_id, relation_type, nature, priority, evidence",
      )
      .or(`source_norm_id.eq.${normData.id},target_norm_id.eq.${normData.id}`)
      .order("priority", { ascending: true })
      .limit(12),
  ]);

  if (occError) {
    throw new Error(`Erro ao carregar ocorrências: ${occError.message}`);
  }

  let relations: NormRelationItem[] = [];
  const rawRelations = (relRows ?? []) as RawNormRelationRow[];
  if (rawRelations.length > 0) {
    const otherIds = Array.from(
      new Set(
        rawRelations.map((r) =>
          r.source_norm_id === normData.id
            ? r.target_norm_id
            : r.source_norm_id,
        ),
      ),
    );
    const { data: relatedNormRows } = await supabase
      .from("legal_norms")
      .select(NORM_SELECT)
      .in("id", otherIds);
    const enrichedRelated = await attachEditorialToNorms(
      (relatedNormRows ?? []) as CatalogNormItem[],
    );
    const relatedById = new Map(enrichedRelated.map((n) => [n.id, n]));
    relations = mapNormRelations(rawRelations, normData.id, relatedById);
  }

  const occurrences = (occData ?? []) as NormOccurrenceItem[];
  const activeOccurrence =
    (requestedOccurrenceId
      ? occurrences.find((o) => o.occurrence_id === requestedOccurrenceId)
      : undefined) ??
    occurrences[0] ??
    null;

  const devices: NormDeviceItem[] = [];
  if (activeOccurrence) {
    const batchSize = 1000;
    let from = 0;

    while (true) {
      const { data: devRows, error: devError } = await supabase
        .from("legal_devices")
        .select(
          "id, source_device_id, parent_id, device_type, label, device_order, legal_device_versions(id, version_kind, text_content, source_legal_state, validation_status, created_at)",
        )
        .eq("occurrence_id", activeOccurrence.id)
        .order("device_order", { ascending: true })
        .range(from, from + batchSize - 1);

      if (devError) {
        throw new Error(`Erro ao carregar dispositivos: ${devError.message}`);
      }
      if (!devRows?.length) break;

      for (const row of devRows) {
        const versions = Array.isArray(row.legal_device_versions)
          ? row.legal_device_versions
          : row.legal_device_versions
            ? [row.legal_device_versions]
            : [];
        const latestVersion = versions[0];
        devices.push({
          id: row.id,
          device_version_id: latestVersion?.id ?? null,
          source_device_id: row.source_device_id,
          parent_id: row.parent_id,
          device_type: row.device_type,
          label: row.label,
          device_order: row.device_order,
          text_content: latestVersion?.text_content ?? "",
          version_kind: latestVersion?.version_kind ?? "source_unverified",
          validation_status:
            latestVersion?.validation_status ??
            "unverified_against_official_sources",
          source_legal_state:
            latestVersion?.source_legal_state ?? "nao_indicado",
        });
      }

      if (devRows.length < batchSize) break;
      from += batchSize;
    }
  }

  return {
    norm: enrichedNorm,
    occurrences,
    activeOccurrence,
    devices,
    relations,
  };
}
