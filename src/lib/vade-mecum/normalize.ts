/**
 * Normaliza termos de busca e textos jurídicos com a mesma regra de
 * `public.normalize_legal_search` no PostgreSQL, preservando palavras
 * iniciadas por "n" (como "norma", "normas", "nacional").
 */
export function normalizeLegalSearch(input: string): string {
  return (input ?? "")
    .toLowerCase()
    .replace(/\bn[úu]meros?\s+(?=\d)/g, "")
    .replace(/\bn[º°]\s*/g, "")
    .replace(/\bn\.\s*(?=\d|\s|$)/g, "")
    .replace(/\bn\s+(?=\d)/g, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/(?<=\d)\.(?=\d)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
