import {
  resolveHighlightRange,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";

export interface StudyNormSummary {
  id: string;
  canonicalSlug: string;
  displayTitle: string;
  shortCode: string | null;
  technicalLine: string;
}

export interface StudyNormRowInput {
  id: string;
  canonical_slug: string;
  species: string;
  number: string | null;
  year: number | null;
  title: string;
  official_identifiers?: {
    senado?: {
      norma_nome?: string | null;
    } | null;
  } | null;
}

export interface ReviewedEditorialInput {
  friendly_name?: string | null;
  short_code?: string | null;
}

const DEVICE_TYPE_LABELS: Record<string, string> = {
  artigo: "Artigo",
  paragrafo: "Parágrafo",
  paragrafo_unico: "Parágrafo único",
  inciso: "Inciso",
  alinea: "Alínea",
  item: "Item",
};

export function formatStudyNormSummary(
  norm: StudyNormRowInput,
  editorial?: ReviewedEditorialInput | null,
): StudyNormSummary {
  const parts = [norm.species];
  if (norm.number) parts.push(`nº ${norm.number}`);
  if (norm.year) parts.push(`/${norm.year}`);
  const technicalLine = parts.join(" ").replace(" /", "/");

  const displayTitle =
    editorial?.friendly_name ||
    norm.official_identifiers?.senado?.norma_nome ||
    norm.title;

  return {
    id: norm.id,
    canonicalSlug: norm.canonical_slug,
    displayTitle,
    shortCode: editorial?.short_code ?? null,
    technicalLine,
  };
}

export function formatDeviceReference(
  deviceType: string,
  label: string | null | undefined,
  deviceOrder: number,
): string {
  const trimmed = label?.trim();
  if (trimmed) return trimmed;
  const typeLabel = DEVICE_TYPE_LABELS[deviceType] ?? "Dispositivo";
  return `${typeLabel} (ordem ${deviceOrder})`;
}

export function buildDeviceDeepLink(
  canonicalSlug: string,
  deviceOrder: number,
): string {
  return `/vade-mecum/${canonicalSlug}#dev-${deviceOrder}`;
}

export function evaluateHighlightVersionStatus(
  highlight: SavedDeviceHighlight,
  latestVersion: { id: string; text_content: string } | null,
): { isPreviousVersion: boolean; isUnresolved: boolean } {
  if (!latestVersion) {
    return {
      isPreviousVersion: Boolean(highlight.deviceVersionId),
      isUnresolved: true,
    };
  }

  const isPreviousVersion = Boolean(
    highlight.deviceVersionId && highlight.deviceVersionId !== latestVersion.id,
  );

  const resolved = resolveHighlightRange(
    latestVersion.text_content,
    highlight,
    latestVersion.id,
  );

  return {
    isPreviousVersion,
    isUnresolved: resolved === null,
  };
}
