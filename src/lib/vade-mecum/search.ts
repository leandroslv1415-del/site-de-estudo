import { normalizeLegalSearch } from "@/lib/vade-mecum/normalize";

export interface ParsedLegalQuery {
  raw: string;
  normalized: string;
  expandedQuery: string;
  numberToken: string | null;
  yearToken: number | null;
}

/**
 * Expande anos de dois dígitos no padrão `<número>/<AA>` de forma determinística:
 * - `00–29` -> `2000–2029`
 * - `30–99` -> `1930–1999`
 */
export function expandTwoDigitYear(twoDigit: number): number {
  return twoDigit <= 29 ? 2000 + twoDigit : 1900 + twoDigit;
}

export function parseLegalQuery(rawQuery: string): ParsedLegalQuery {
  const raw = rawQuery.trim();
  const normalized = normalizeLegalSearch(raw);

  if (!normalized) {
    return {
      raw,
      normalized: "",
      expandedQuery: "",
      numberToken: null,
      yearToken: null,
    };
  }

  // Padrão explícito `<número>/<AA>` (ex.: `8.078/90`, `10406/02`)
  const slashTwoDigitMatch = raw.match(/(\d[\d.]*)\s*\/\s*(\d{2})(?!\d)/);
  if (slashTwoDigitMatch) {
    const numberToken = slashTwoDigitMatch[1].replace(/\./g, "");
    const yearToken = expandTwoDigitYear(Number(slashTwoDigitMatch[2]));
    const expandedQuery = normalized.replace(
      new RegExp(`\\b${slashTwoDigitMatch[2]}\\b$`),
      String(yearToken),
    );
    return {
      raw,
      normalized,
      expandedQuery,
      numberToken,
      yearToken,
    };
  }

  // Padrão explícito `<número>/<AAAA>` ou `<número> <AAAA>`
  const numYearMatch = normalized.match(/\b(\d{1,6})\s+((?:18|19|20)\d{2})\b/);
  if (numYearMatch) {
    return {
      raw,
      normalized,
      expandedQuery: normalized,
      numberToken: numYearMatch[1],
      yearToken: Number(numYearMatch[2]),
    };
  }

  // Padrão numérico isolado (ex.: `8078`, `10406`, `2848`)
  const standaloneNumMatch = normalized.match(/^(?:[a-z]+\s+)*(\d{1,6})$/);
  if (standaloneNumMatch) {
    const candidate = standaloneNumMatch[1];
    const asNum = Number(candidate);
    const isPureFourDigitYear =
      normalized === candidate &&
      candidate.length === 4 &&
      asNum >= 1930 &&
      asNum <= 2030 &&
      !["1040", "1310", "2848", "3689", "4657", "5172", "5452", "8078", "9503"].includes(
        candidate,
      );

    return {
      raw,
      normalized,
      expandedQuery: normalized,
      numberToken: isPureFourDigitYear ? null : candidate,
      yearToken: isPureFourDigitYear ? asNum : null,
    };
  }

  return {
    raw,
    normalized,
    expandedQuery: normalized,
    numberToken: null,
    yearToken: null,
  };
}

export interface RankableNorm {
  canonical_slug: string;
  species: string;
  number: string | null;
  year: number | null;
  title: string;
  ementa: string | null;
  friendly_name?: string | null;
  short_code?: string | null;
  aliases?: string[];
  similarity_score?: number;
}

export function scoreLegalSearchCandidate(
  item: RankableNorm,
  parsed: ParsedLegalQuery,
): number {
  const term = parsed.expandedQuery;
  if (!term) return 0;

  let score = 0;

  // 1. Identificação jurídica exata (slug, ou número + ano, ou número exato)
  if (item.canonical_slug === parsed.raw.toLowerCase()) {
    score = Math.max(score, 1200);
  }
  if (parsed.numberToken && item.number === parsed.numberToken) {
    if (parsed.yearToken && item.year === parsed.yearToken) {
      score = Math.max(score, 1150);
    } else if (!parsed.yearToken) {
      score = Math.max(score, 1000);
    }
  }

  // 2. Sigla exata (somente se revisada / presente no objeto público)
  if (
    item.short_code &&
    normalizeLegalSearch(item.short_code) === parsed.normalized
  ) {
    score = Math.max(score, 950);
  }

  // 3. Nome amigável exato
  const normFriendly = item.friendly_name
    ? normalizeLegalSearch(item.friendly_name)
    : "";
  if (normFriendly && normFriendly === term) {
    score = Math.max(score, 850);
  }

  // 4. Alias exato
  const normAliases = (item.aliases ?? []).map((a) => normalizeLegalSearch(a));
  if (normAliases.some((a) => a === term)) {
    score = Math.max(score, 750);
  }

  // 5. Nome amigável parcial ou alias parcial
  if (normFriendly && normFriendly.includes(term)) {
    score = Math.max(score, 550);
  }
  if (normAliases.some((a) => a.includes(term))) {
    score = Math.max(score, 500);
  }

  // 6. Título oficial
  const normTitle = normalizeLegalSearch(item.title);
  if (normTitle.includes(term)) {
    score = Math.max(score, 400);
  }

  // 7. Espécie + número + ano combinados
  const normTech = normalizeLegalSearch(
    `${item.species} ${item.number ?? ""} ${item.year ?? ""}`,
  );
  if (normTech.includes(term)) {
    score = Math.max(score, 350);
  }

  // 8. Ementa
  const normEmenta = item.ementa ? normalizeLegalSearch(item.ementa) : "";
  if (normEmenta && normEmenta.includes(term)) {
    score = Math.max(score, 200);
  }

  // 9. Similaridade textual (pg_trgm)
  const simBonus = (item.similarity_score ?? 0) * 100;
  return score + simBonus;
}
