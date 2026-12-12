import { expect, it } from "vitest";
import {
  currentPage,
  destinations,
  searchPages,
  sections,
} from "@/components/shell/navigation";
it("keeps paths unique and matches exact routes", () => {
  expect(new Set(destinations.map((d) => d.href)).size).toBe(
    destinations.length,
  );
  expect(currentPage("/")?.label).toBe("Visão geral");
  expect(currentPage("/questoes")?.label).toBe("Questões");
  expect(currentPage("/questoes-extra")).toBeUndefined();
  expect(sections.flatMap((s) => s.items).map((d) => d.href)).not.toContain(
    "/design-system",
  );
});
it.each([
  ["  QUESTOES ", "/questoes"],
  ["anotações", "/anotacoes"],
  ["legislacao", "/vade-mecum"],
  ["caderno-de-erros", "/caderno-de-erros"],
  ["ajustes", "/configuracoes"],
])("finds %s", (term, path) => expect(searchPages(term)[0]?.href).toBe(path));
it("shows the index for blank input and no invented results", () => {
  expect(searchPages(" ")).toHaveLength(destinations.length);
  expect(searchPages("artigo 27")).toEqual([]);
});
