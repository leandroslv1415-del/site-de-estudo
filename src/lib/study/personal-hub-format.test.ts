import { describe, expect, it } from "vitest";
import {
  buildDeviceDeepLink,
  evaluateHighlightVersionStatus,
  formatDeviceReference,
  formatStudyNormSummary,
} from "@/lib/study/personal-hub-format";
import type { SavedDeviceHighlight } from "@/lib/study/highlights";

describe("personal-hub-format", () => {
  it("prioritizes reviewed editorial friendly_name and falls back to official title", () => {
    const baseNorm = {
      id: "n1",
      canonical_slug: "lei-10406-2002",
      species: "Lei",
      number: "10406",
      year: 2002,
      title: "LEI Nº 10.406, DE 10 DE JANEIRO DE 2002",
      official_identifiers: {
        senado: { norma_nome: "Lei nº 10.406/2002" },
      },
    };

    expect(
      formatStudyNormSummary(baseNorm, {
        friendly_name: "Código Civil",
        short_code: "CC",
      }),
    ).toEqual({
      id: "n1",
      canonicalSlug: "lei-10406-2002",
      displayTitle: "Código Civil",
      shortCode: "CC",
      technicalLine: "Lei nº 10406/2002",
    });

    expect(formatStudyNormSummary(baseNorm, null).displayTitle).toBe(
      "Lei nº 10.406/2002",
    );
  });

  it("formats device reference and deep link with #dev-{order}", () => {
    expect(formatDeviceReference("artigo", "Art. 421", 123)).toBe("Art. 421");
    expect(formatDeviceReference("inciso", "", 45)).toBe("Inciso (ordem 45)");
    expect(buildDeviceDeepLink("lei-10406-2002", 123)).toBe(
      "/vade-mecum/lei-10406-2002#dev-123",
    );
  });

  it("detects previous version and unresolved highlights without hiding data", () => {
    const baseHighlight: SavedDeviceHighlight = {
      id: "h1",
      deviceId: "d1",
      deviceVersionId: "v1",
      selectedText: "liberdade contratual",
      startOffset: 2,
      endOffset: 22,
      prefixText: "A ",
      suffixText: " será exercida",
      color: "yellow",
    };

    expect(
      evaluateHighlightVersionStatus(baseHighlight, {
        id: "v1",
        text_content: "A liberdade contratual será exercida.",
      }),
    ).toEqual({ isPreviousVersion: false, isUnresolved: false });

    expect(
      evaluateHighlightVersionStatus(baseHighlight, {
        id: "v2",
        text_content: "Caput: A liberdade contratual será exercida.",
      }),
    ).toEqual({ isPreviousVersion: true, isUnresolved: false });

    expect(
      evaluateHighlightVersionStatus(baseHighlight, {
        id: "v2",
        text_content: "Texto completamente alterado sem o trecho antigo.",
      }),
    ).toEqual({ isPreviousVersion: true, isUnresolved: true });

    expect(evaluateHighlightVersionStatus(baseHighlight, null)).toEqual({
      isPreviousVersion: true,
      isUnresolved: true,
    });
  });
});
