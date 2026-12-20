import { describe, expect, it } from "vitest";
import { normalizeLegalSearch } from "@/lib/vade-mecum/normalize";

describe("normalizeLegalSearch", () => {
  it.each([
    ["Código Civil", "codigo civil"],
    ["codigo civil", "codigo civil"],
    ["Lei nº 8.078/1990", "lei 8078 1990"],
    ["Lei n. 8.078/1990", "lei 8078 1990"],
    ["Lei número 8.078/1990", "lei 8078 1990"],
    ["8078/1990", "8078 1990"],
    ["8.078/90", "8078 90"],
    ["Decreto-Lei nº 2.848/1940", "decreto lei 2848 1940"],
    ["Maria da Penha", "maria da penha"],
    ["norma", "norma"],
    ["normas", "normas"],
    ["nacional", "nacional"],
    ["novo código civil", "novo codigo civil"],
  ])("normaliza %s para %s", (input, expected) => {
    expect(normalizeLegalSearch(input)).toBe(expected);
  });
});
