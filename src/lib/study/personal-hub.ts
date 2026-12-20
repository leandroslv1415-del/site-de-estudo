import "server-only";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  isValidHighlightColor,
  type HighlightColor,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";
import {
  buildDeviceDeepLink,
  evaluateHighlightVersionStatus,
  formatDeviceReference,
  formatStudyNormSummary,
  type ReviewedEditorialInput,
  type StudyNormRowInput,
  type StudyNormSummary,
} from "@/lib/study/personal-hub-format";

export const HUB_PAGE_SIZE = 12;

export interface StudyFavoriteItem {
  normId: string;
  createdAt: string;
  norm: StudyNormSummary;
  href: string;
}

export interface StudyNoteItem {
  id: string;
  deviceId: string;
  content: string;
  updatedAt: string;
  deviceReference: string;
  norm: StudyNormSummary;
  href: string;
}

export interface StudyHighlightItem {
  id: string;
  deviceId: string;
  selectedText: string;
  color: HighlightColor;
  createdAt: string;
  deviceReference: string;
  norm: StudyNormSummary;
  href: string;
  isPreviousVersion: boolean;
  isUnresolved: boolean;
}

export interface PaginatedSection<T> {
  items: T[];
  totalCount: number;
  hasMore: boolean;
}

export interface PersonalStudyHubData {
  favorites: PaginatedSection<StudyFavoriteItem>;
  notes: PaginatedSection<StudyNoteItem>;
  highlights: PaginatedSection<StudyHighlightItem>;
}

type SupabaseClientType = Awaited<ReturnType<typeof createServerSupabaseClient>>;

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

async function fetchReviewedEditorialMap(
  supabase: SupabaseClientType,
  normIds: string[],
): Promise<Map<string, ReviewedEditorialInput>> {
  const uniqueIds = Array.from(new Set(normIds));
  if (uniqueIds.length === 0) return new Map();

  const { data } = await supabase
    .from("legal_norm_editorial")
    .select("norm_id, friendly_name, short_code")
    .eq("curation_status", "reviewed")
    .in("norm_id", uniqueIds);

  const map = new Map<string, ReviewedEditorialInput>();
  for (const row of data ?? []) {
    map.set(row.norm_id, {
      friendly_name: row.friendly_name,
      short_code: row.short_code,
    });
  }
  return map;
}

interface RawFavoriteRow {
  norm_id: string;
  created_at: string;
  legal_norms: StudyNormRowInput | StudyNormRowInput[] | null;
}

interface RawDeviceJoin {
  id: string;
  device_type: string;
  label: string;
  device_order: number;
  legal_norm_occurrences:
    | {
        occurrence_id: string;
        legal_norms: StudyNormRowInput | StudyNormRowInput[] | null;
      }
    | Array<{
        occurrence_id: string;
        legal_norms: StudyNormRowInput | StudyNormRowInput[] | null;
      }>
    | null;
  legal_device_versions?:
    | Array<{ id: string; text_content: string; created_at: string }>
    | { id: string; text_content: string; created_at: string }
    | null;
}

interface RawNoteRow {
  id: string;
  device_id: string;
  content: string;
  updated_at: string;
  legal_devices: RawDeviceJoin | RawDeviceJoin[] | null;
}

interface RawHighlightRow {
  id: string;
  device_id: string;
  device_version_id: string | null;
  selected_text: string;
  start_offset: number;
  end_offset: number;
  prefix_text: string | null;
  suffix_text: string | null;
  color: string;
  created_at: string;
  legal_devices: RawDeviceJoin | RawDeviceJoin[] | null;
}

function mapFavorites(
  rows: RawFavoriteRow[],
  editorialMap: Map<string, ReviewedEditorialInput>,
): StudyFavoriteItem[] {
  const items: StudyFavoriteItem[] = [];
  for (const row of rows) {
    const normRow = unwrapOne(row.legal_norms);
    if (!normRow) continue;
    const norm = formatStudyNormSummary(
      normRow,
      editorialMap.get(normRow.id) ?? null,
    );
    items.push({
      normId: row.norm_id,
      createdAt: row.created_at,
      norm,
      href: `/vade-mecum/${norm.canonicalSlug}`,
    });
  }
  return items;
}

function mapNotes(
  rows: RawNoteRow[],
  editorialMap: Map<string, ReviewedEditorialInput>,
): StudyNoteItem[] {
  const items: StudyNoteItem[] = [];
  for (const row of rows) {
    const device = unwrapOne(row.legal_devices);
    const occ = unwrapOne(device?.legal_norm_occurrences);
    const normRow = unwrapOne(occ?.legal_norms);
    if (!device || !normRow) continue;
    const norm = formatStudyNormSummary(
      normRow,
      editorialMap.get(normRow.id) ?? null,
    );
    items.push({
      id: row.id,
      deviceId: row.device_id,
      content: row.content,
      updatedAt: row.updated_at,
      deviceReference: formatDeviceReference(
        device.device_type,
        device.label,
        device.device_order,
      ),
      norm,
      href: buildDeviceDeepLink(norm.canonicalSlug, device.device_order),
    });
  }
  return items;
}

function mapHighlights(
  rows: RawHighlightRow[],
  editorialMap: Map<string, ReviewedEditorialInput>,
): StudyHighlightItem[] {
  const items: StudyHighlightItem[] = [];
  for (const row of rows) {
    const device = unwrapOne(row.legal_devices);
    const occ = unwrapOne(device?.legal_norm_occurrences);
    const normRow = unwrapOne(occ?.legal_norms);
    if (!device || !normRow) continue;

    const versionsRaw = device.legal_device_versions;
    const versions = Array.isArray(versionsRaw)
      ? versionsRaw
      : versionsRaw
        ? [versionsRaw]
        : [];
    const latestVersion =
      versions.length > 1
        ? [...versions].sort((a, b) =>
            b.created_at.localeCompare(a.created_at),
          )[0] ?? null
        : (versions[0] ?? null);

    const color = isValidHighlightColor(row.color) ? row.color : "yellow";
    const savedHighlight: SavedDeviceHighlight = {
      id: row.id,
      deviceId: row.device_id,
      deviceVersionId: row.device_version_id,
      selectedText: row.selected_text,
      startOffset: row.start_offset,
      endOffset: row.end_offset,
      prefixText: row.prefix_text ?? "",
      suffixText: row.suffix_text ?? "",
      color,
    };

    const { isPreviousVersion, isUnresolved } = evaluateHighlightVersionStatus(
      savedHighlight,
      latestVersion
        ? { id: latestVersion.id, text_content: latestVersion.text_content }
        : null,
    );

    const norm = formatStudyNormSummary(
      normRow,
      editorialMap.get(normRow.id) ?? null,
    );

    items.push({
      id: row.id,
      deviceId: row.device_id,
      selectedText: row.selected_text,
      color,
      createdAt: row.created_at,
      deviceReference: formatDeviceReference(
        device.device_type,
        device.label,
        device.device_order,
      ),
      norm,
      href: buildDeviceDeepLink(norm.canonicalSlug, device.device_order),
      isPreviousVersion,
      isUnresolved,
    });
  }
  return items;
}

const NORM_JOIN_COLUMNS =
  "id, canonical_slug, species, number, year, title, official_identifiers";

async function queryFavoritesRaw(
  supabase: SupabaseClientType,
  offset: number,
  limit: number,
) {
  const { data, count, error } = await supabase
    .from("user_favorite_norms")
    .select(`norm_id, created_at, legal_norms!inner(${NORM_JOIN_COLUMNS})`, {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Erro ao carregar favoritos: ${error.message}`);
  }
  return {
    rows: (data ?? []) as unknown as RawFavoriteRow[],
    totalCount: count ?? 0,
  };
}

async function queryNotesRaw(
  supabase: SupabaseClientType,
  offset: number,
  limit: number,
) {
  const { data, count, error } = await supabase
    .from("user_device_notes")
    .select(
      `id, device_id, content, updated_at, legal_devices!inner(id, device_type, label, device_order, legal_norm_occurrences!inner(occurrence_id, legal_norms!inner(${NORM_JOIN_COLUMNS})))`,
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Erro ao carregar anotações: ${error.message}`);
  }
  return {
    rows: (data ?? []) as unknown as RawNoteRow[],
    totalCount: count ?? 0,
  };
}

async function queryHighlightsRaw(
  supabase: SupabaseClientType,
  offset: number,
  limit: number,
) {
  const { data, count, error } = await supabase
    .from("user_device_highlights")
    .select(
      `id, device_id, device_version_id, selected_text, start_offset, end_offset, prefix_text, suffix_text, color, created_at, legal_devices!inner(id, device_type, label, device_order, legal_norm_occurrences!inner(occurrence_id, legal_norms!inner(${NORM_JOIN_COLUMNS})), legal_device_versions(id, text_content, created_at))`,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Erro ao carregar grifos: ${error.message}`);
  }
  return {
    rows: (data ?? []) as unknown as RawHighlightRow[],
    totalCount: count ?? 0,
  };
}

/**
 * Carrega a central de estudos pessoais do usuário autenticado:
 * 3 consultas agregadas em paralelo + 1 consulta em lote à camada editorial revisada.
 */
export async function fetchPersonalStudyHubData(
  limit = HUB_PAGE_SIZE,
): Promise<PersonalStudyHubData | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createServerSupabaseClient(false);

  const [favRes, notesRes, hlRes] = await Promise.all([
    queryFavoritesRaw(supabase, 0, limit),
    queryNotesRaw(supabase, 0, limit),
    queryHighlightsRaw(supabase, 0, limit),
  ]);

  const normIds: string[] = [];
  for (const r of favRes.rows) {
    const n = unwrapOne(r.legal_norms);
    if (n?.id) normIds.push(n.id);
  }
  for (const r of notesRes.rows) {
    const d = unwrapOne(r.legal_devices);
    const o = unwrapOne(d?.legal_norm_occurrences);
    const n = unwrapOne(o?.legal_norms);
    if (n?.id) normIds.push(n.id);
  }
  for (const r of hlRes.rows) {
    const d = unwrapOne(r.legal_devices);
    const o = unwrapOne(d?.legal_norm_occurrences);
    const n = unwrapOne(o?.legal_norms);
    if (n?.id) normIds.push(n.id);
  }

  const editorialMap = await fetchReviewedEditorialMap(supabase, normIds);

  const favorites = mapFavorites(favRes.rows, editorialMap);
  const notes = mapNotes(notesRes.rows, editorialMap);
  const highlights = mapHighlights(hlRes.rows, editorialMap);

  return {
    favorites: {
      items: favorites,
      totalCount: favRes.totalCount,
      hasMore: favorites.length < favRes.totalCount,
    },
    notes: {
      items: notes,
      totalCount: notesRes.totalCount,
      hasMore: notes.length < notesRes.totalCount,
    },
    highlights: {
      items: highlights,
      totalCount: hlRes.totalCount,
      hasMore: highlights.length < hlRes.totalCount,
    },
  };
}

export async function fetchPersonalFavoritesPage(
  offset: number,
  limit = HUB_PAGE_SIZE,
): Promise<PaginatedSection<StudyFavoriteItem>> {
  const supabase = await createServerSupabaseClient(false);
  const { rows, totalCount } = await queryFavoritesRaw(supabase, offset, limit);
  const normIds = rows
    .map((r) => unwrapOne(r.legal_norms)?.id)
    .filter((id): id is string => Boolean(id));
  const editorialMap = await fetchReviewedEditorialMap(supabase, normIds);
  const items = mapFavorites(rows, editorialMap);
  return {
    items,
    totalCount,
    hasMore: offset + items.length < totalCount,
  };
}

export async function fetchPersonalNotesPage(
  offset: number,
  limit = HUB_PAGE_SIZE,
): Promise<PaginatedSection<StudyNoteItem>> {
  const supabase = await createServerSupabaseClient(false);
  const { rows, totalCount } = await queryNotesRaw(supabase, offset, limit);
  const normIds = rows
    .map((r) => {
      const d = unwrapOne(r.legal_devices);
      const o = unwrapOne(d?.legal_norm_occurrences);
      return unwrapOne(o?.legal_norms)?.id;
    })
    .filter((id): id is string => Boolean(id));
  const editorialMap = await fetchReviewedEditorialMap(supabase, normIds);
  const items = mapNotes(rows, editorialMap);
  return {
    items,
    totalCount,
    hasMore: offset + items.length < totalCount,
  };
}

export async function fetchPersonalHighlightsPage(
  offset: number,
  limit = HUB_PAGE_SIZE,
): Promise<PaginatedSection<StudyHighlightItem>> {
  const supabase = await createServerSupabaseClient(false);
  const { rows, totalCount } = await queryHighlightsRaw(supabase, offset, limit);
  const normIds = rows
    .map((r) => {
      const d = unwrapOne(r.legal_devices);
      const o = unwrapOne(d?.legal_norm_occurrences);
      return unwrapOne(o?.legal_norms)?.id;
    })
    .filter((id): id is string => Boolean(id));
  const editorialMap = await fetchReviewedEditorialMap(supabase, normIds);
  const items = mapHighlights(rows, editorialMap);
  return {
    items,
    totalCount,
    hasMore: offset + items.length < totalCount,
  };
}
