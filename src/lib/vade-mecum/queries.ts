import "server-only";
import { resolveCode } from "@/lib/vade-mecum/codes";

import { createPublicSupabaseClient } from "@/lib/supabase/public";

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
}

export interface CatalogQueryParams {
  q?: string;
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
}

function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[,()%*]/g, " ").trim();
}

export async function fetchCatalogNorms(
  params: CatalogQueryParams,
): Promise<CatalogQueryResult> {
  const supabase = createPublicSupabaseClient();
  const pageSize = Math.min(Math.max(params.pageSize ?? 24, 1), 60);
  const page = Math.max(params.page ?? 1, 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("legal_norms")
    .select(
      "id, canonical_slug, species, number, year, title, popular_name, ementa, publication_date, validation_status, official_identifiers",
      { count: "exact" },
    );

  const cleanQ = params.q ? sanitizeSearchTerm(params.q) : "";
  const slug = resolveCode(cleanQ);
  if (slug) {
    query = query.eq("canonical_slug", slug);
  } else if (cleanQ) {
    if (/^\d+$/.test(cleanQ)) {
      const numVal = Number(cleanQ);
      if (cleanQ.length === 4 && numVal >= 1800 && numVal <= 2100) {
        query = query.or(
          `number.eq.${cleanQ},year.eq.${numVal},title.ilike.%${cleanQ}%`,
        );
      } else {
        query = query.or(`number.eq.${cleanQ},title.ilike.%${cleanQ}%`);
      }
    } else {
      query = query.or(
        `title.ilike.%${cleanQ}%,popular_name.ilike.%${cleanQ}%,canonical_slug.ilike.%${cleanQ}%,ementa.ilike.%${cleanQ}%`,
      );
    }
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
    .order("year", { ascending: false, nullsFirst: false })
    .order("title", { ascending: true })
    .order("canonical_slug")
    .range(from, to);

  if (error) {
    throw new Error(`Erro ao consultar catálogo de normas: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items: (data ?? []) as CatalogNormItem[],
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
    .select(
      "id, canonical_slug, species, number, year, title, popular_name, ementa, publication_date, validation_status, official_identifiers",
    )
    .eq("canonical_slug", slug)
    .maybeSingle();

  if (normError) {
    throw new Error(`Erro ao carregar norma: ${normError.message}`);
  }
  if (!normData) {
    return null;
  }

  const { data: occData, error: occError } = await supabase
    .from("legal_norm_occurrences")
    .select(
      "id, occurrence_id, provisional_norm_id, start_page, end_page, identification_status, extraction_completeness, validation_status, devices_count",
    )
    .eq("norm_id", normData.id)
    .order("occurrence_id", { ascending: true });

  if (occError) {
    throw new Error(`Erro ao carregar ocorrências: ${occError.message}`);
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
          "id, source_device_id, parent_id, device_type, label, device_order, legal_device_versions(version_kind, text_content, source_legal_state, validation_status, created_at)",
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
    norm: normData as CatalogNormItem,
    occurrences,
    activeOccurrence,
    devices,
  };
}
