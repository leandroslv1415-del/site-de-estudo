import { describe, expect, it } from "vitest";
import {
  expandTwoDigitYear,
  parseLegalQuery,
  scoreLegalSearchCandidate,
} from "@/lib/vade-mecum/search";

describe("expandTwoDigitYear", () => {
  it("expande 00-29 para 2000-2029 e 30-99 para 1930-1999", () => {
    expect(expandTwoDigitYear(2)).toBe(2002);
    expect(expandTwoDigitYear(15)).toBe(2015);
    expect(expandTwoDigitYear(29)).toBe(2029);
    expect(expandTwoDigitYear(30)).toBe(1930);
    expect(expandTwoDigitYear(40)).toBe(1940);
    expect(expandTwoDigitYear(90)).toBe(1990);
  });
});

describe("parseLegalQuery", () => {
  it("expande ano de 2 dígitos em 8.078/90 e 10.406/02", () => {
    const cdc = parseLegalQuery("8.078/90");
    expect(cdc.numberToken).toBe("8078");
    expect(cdc.yearToken).toBe(1990);
    expect(cdc.expandedQuery).toBe("8078 1990");

    const cc = parseLegalQuery("10.406/02");
    expect(cc.numberToken).toBe("10406");
    expect(cc.yearToken).toBe(2002);
    expect(cc.expandedQuery).toBe("10406 2002");
  });

  it("extrai número em Lei 8078 e Decreto Lei 2848", () => {
    expect(parseLegalQuery("Lei 8078").numberToken).toBe("8078");
    expect(parseLegalQuery("Decreto Lei 2848").numberToken).toBe("2848");
  });
});

describe("scoreLegalSearchCandidate", () => {
  it("prioriza sigla exata CDC sobre menção fraca em ementa", () => {
    const parsed = parseLegalQuery("CDC");
    const cdcScore = scoreLegalSearchCandidate(
      {
        canonical_slug: "lei-8078-1990",
        species: "Lei",
        number: "8078",
        year: 1990,
        title: "Lei n. 8.078, de 11 de setembro de 1990",
        ementa: "Dispõe sobre a proteção do consumidor.",
        friendly_name: "Código de Defesa do Consumidor",
        short_code: "CDC",
        similarity_score: 0.2,
      },
      parsed,
    );
    const ementaMentionScore = scoreLegalSearchCandidate(
      {
        canonical_slug: "lei-11076-2004",
        species: "Lei",
        number: "11076",
        year: 2004,
        title: "Lei n. 11.076, de 30 de dezembro de 2004",
        ementa: "Dispõe sobre o CDA e o CDC do agronegócio.",
        friendly_name: null,
        short_code: null,
        similarity_score: 0.4,
      },
      parsed,
    );

    expect(cdcScore).toBeGreaterThan(ementaMentionScore);
  });

  it("funciona com fallback para norma sem curadoria usando dados jurídicos", () => {
    const parsed = parseLegalQuery("Lei 11076");
    const score = scoreLegalSearchCandidate(
      {
        canonical_slug: "lei-11076-2004",
        species: "Lei",
        number: "11076",
        year: 2004,
        title: "Lei n. 11.076, de 30 de dezembro de 2004",
        ementa: null,
        friendly_name: null,
        short_code: null,
        similarity_score: 0.5,
      },
      parsed,
    );
    expect(score).toBeGreaterThanOrEqual(1000);
  });
});
