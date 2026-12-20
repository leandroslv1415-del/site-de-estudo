export const HIGHLIGHT_COLORS = [
  "yellow",
  "green",
  "blue",
  "pink",
  "purple",
] as const;

export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const HIGHLIGHT_COLOR_META: Record<
  HighlightColor,
  { label: string; bgClass: string; swatchClass: string }
> = {
  yellow: {
    label: "amarelo",
    bgClass: "bg-amber-200/75 dark:bg-amber-400/25 text-inherit",
    swatchClass: "bg-amber-300 border-amber-500",
  },
  green: {
    label: "verde",
    bgClass: "bg-emerald-200/75 dark:bg-emerald-400/25 text-inherit",
    swatchClass: "bg-emerald-300 border-emerald-500",
  },
  blue: {
    label: "azul",
    bgClass: "bg-sky-200/75 dark:bg-sky-400/25 text-inherit",
    swatchClass: "bg-sky-300 border-sky-500",
  },
  pink: {
    label: "rosa",
    bgClass: "bg-rose-200/75 dark:bg-rose-400/25 text-inherit",
    swatchClass: "bg-rose-300 border-rose-500",
  },
  purple: {
    label: "roxo",
    bgClass: "bg-violet-200/75 dark:bg-violet-400/25 text-inherit",
    swatchClass: "bg-violet-300 border-violet-500",
  },
};

export interface SavedDeviceHighlight {
  id: string;
  deviceId: string;
  deviceVersionId: string | null;
  selectedText: string;
  startOffset: number;
  endOffset: number;
  prefixText: string;
  suffixText: string;
  color: HighlightColor;
}

export interface ResolvedHighlight extends SavedDeviceHighlight {
  resolvedStart: number;
  resolvedEnd: number;
  relocated: boolean;
}

export interface HighlightSegment {
  text: string;
  start: number;
  end: number;
  highlight: ResolvedHighlight | null;
}

export function isValidHighlightColor(value: string): value is HighlightColor {
  return (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

export function hasRangeOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Reconcilia um grifo salvo contra o texto atualmente exibido no dispositivo:
 * 1. Tenta offsets originais se a versão coincidir (ou mesmo se diferir, se exato);
 * 2. Se falhar, procura `selectedText` com apoio de `prefixText`/`suffixText`;
 * 3. Se houver 0 ocorrências ou ambiguidade irresolvível, retorna `null` (sem excluir).
 */
export function resolveHighlightRange(
  currentText: string,
  highlight: SavedDeviceHighlight,
  currentVersionId: string | null,
): ResolvedHighlight | null {
  const { startOffset, endOffset, selectedText, prefixText, suffixText } =
    highlight;

  if (!selectedText) return null;

  // 1. Tenta offsets originais quando versão é a mesma
  if (
    highlight.deviceVersionId === currentVersionId &&
    startOffset >= 0 &&
    endOffset <= currentText.length &&
    endOffset > startOffset &&
    currentText.slice(startOffset, endOffset) === selectedText
  ) {
    return {
      ...highlight,
      resolvedStart: startOffset,
      resolvedEnd: endOffset,
      relocated: false,
    };
  }

  // 2. Procura todas as ocorrências exatas de selectedText
  const matches: number[] = [];
  let idx = currentText.indexOf(selectedText);
  while (idx !== -1) {
    matches.push(idx);
    idx = currentText.indexOf(selectedText, idx + 1);
  }

  if (matches.length === 0) {
    return null;
  }

  if (matches.length === 1) {
    const start = matches[0];
    return {
      ...highlight,
      resolvedStart: start,
      resolvedEnd: start + selectedText.length,
      relocated: true,
    };
  }

  // 3. Múltiplas ocorrências: tenta desambiguar usando prefixText / suffixText
  if (prefixText || suffixText) {
    const contextMatches = matches.filter((pos) => {
      const before = currentText.slice(
        Math.max(0, pos - prefixText.length),
        pos,
      );
      const after = currentText.slice(
        pos + selectedText.length,
        pos + selectedText.length + suffixText.length,
      );
      const prefixOk = !prefixText || before === prefixText;
      const suffixOk = !suffixText || after === suffixText;
      return prefixOk && suffixOk;
    });

    if (contextMatches.length === 1) {
      const start = contextMatches[0];
      return {
        ...highlight,
        resolvedStart: start,
        resolvedEnd: start + selectedText.length,
        relocated: true,
      };
    }
  }

  // Ambíguo ou sem contexto suficiente
  return null;
}

export function resolveDeviceHighlights(
  currentText: string,
  highlights: SavedDeviceHighlight[],
  currentVersionId: string | null,
): ResolvedHighlight[] {
  const resolved: ResolvedHighlight[] = [];
  const sorted = [...highlights].sort((a, b) => a.startOffset - b.startOffset);

  for (const h of sorted) {
    const r = resolveHighlightRange(currentText, h, currentVersionId);
    if (!r) continue;
    const overlapsExisting = resolved.some((prev) =>
      hasRangeOverlap(
        prev.resolvedStart,
        prev.resolvedEnd,
        r.resolvedStart,
        r.resolvedEnd,
      ),
    );
    if (!overlapsExisting) {
      resolved.push(r);
    }
  }

  return resolved.sort((a, b) => a.resolvedStart - b.resolvedStart);
}

export function buildHighlightSegments(
  text: string,
  resolvedHighlights: ResolvedHighlight[],
): HighlightSegment[] {
  if (!resolvedHighlights.length) {
    return [{ text, start: 0, end: text.length, highlight: null }];
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const h of resolvedHighlights) {
    if (h.resolvedStart > cursor) {
      segments.push({
        text: text.slice(cursor, h.resolvedStart),
        start: cursor,
        end: h.resolvedStart,
        highlight: null,
      });
    }
    segments.push({
      text: text.slice(h.resolvedStart, h.resolvedEnd),
      start: h.resolvedStart,
      end: h.resolvedEnd,
      highlight: h,
    });
    cursor = h.resolvedEnd;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      start: cursor,
      end: text.length,
      highlight: null,
    });
  }

  return segments;
}

export function extractPrefixSuffix(
  fullText: string,
  startOffset: number,
  endOffset: number,
): { prefixText: string; suffixText: string } {
  return {
    prefixText: fullText.slice(Math.max(0, startOffset - 120), startOffset),
    suffixText: fullText.slice(endOffset, endOffset + 120),
  };
}
