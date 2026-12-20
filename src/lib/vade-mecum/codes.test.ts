import { expect, it } from "vitest";
import { codes, resolveCode } from "@/lib/vade-mecum/codes";

it("resolve siglas, nomes e apelidos sem acentos", () => {
  for (const [short, name, slug, ...aliases] of codes) {
    for (const term of [short, name, ...aliases]) {
      expect(resolveCode(term.toLowerCase())).toBe(slug);
    }
  }
  expect(resolveCode(" Codigo   CIVIL ")).toBe("lei-10406-2002");
  expect(resolveCode("CONSUMIDOR")).toBe("lei-8078-1990");
});

it("preserva a busca livre e numérica fora dos apelidos exatos", () => {
  for (const term of ["civil", "cp extra", "8078", "1990", ""]) {
    expect(resolveCode(term)).toBeUndefined();
  }
});
