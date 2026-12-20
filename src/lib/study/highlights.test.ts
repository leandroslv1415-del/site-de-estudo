import { describe, expect, it } from "vitest";
import {
  buildHighlightSegments,
  hasRangeOverlap,
  resolveDeviceHighlights,
  resolveHighlightRange,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";
import { validateHighlightInput } from "@/lib/study/validation";

function makeHighlight(
  overrides: Partial<SavedDeviceHighlight> = {},
): SavedDeviceHighlight {
  return {
    id: "h1",
    deviceId: "d1",
    deviceVersionId: "v1",
    selectedText: "liberdade de contratar",
    startOffset: 2,
    endOffset: 24,
    prefixText: "A ",
    suffixText: " será exercida",
    color: "yellow",
    ...overrides,
  };
}

describe("hasRangeOverlap", () => {
  it("detecta sobreposição mas permite intervalos adjacentes", () => {
    expect(hasRangeOverlap(0, 5, 4, 10)).toBe(true);
    expect(hasRangeOverlap(2, 8, 3, 6)).toBe(true);
    expect(hasRangeOverlap(0, 5, 5, 10)).toBe(false);
    expect(hasRangeOverlap(5, 10, 0, 5)).toBe(false);
  });
});

describe("resolveHighlightRange (4 casos obrigatórios de realocação)", () => {
  it("Caso 1: texto idêntico -> offsets resolvem", () => {
    const text = "A liberdade de contratar será exercida.";
    const res = resolveHighlightRange(text, makeHighlight(), "v1");
    expect(res).toMatchObject({
      resolvedStart: 2,
      resolvedEnd: 24,
      relocated: false,
    });
  });

  it("Caso 2: prefixo alterado, trecho igual -> reencontra por contexto", () => {
    const text = "Art. 421. A liberdade de contratar será exercida.";
    const res = resolveHighlightRange(text, makeHighlight(), "v2");
    expect(res).toMatchObject({
      resolvedStart: 12,
      resolvedEnd: 34,
      relocated: true,
    });
  });

  it("Caso 3: trecho aparece duas vezes sem contexto suficiente -> unresolved", () => {
    const text = "A norma trata da norma geral.";
    const res = resolveHighlightRange(
      text,
      makeHighlight({
        selectedText: "norma",
        startOffset: 99,
        endOffset: 104,
        prefixText: "",
        suffixText: "",
      }),
      "v2",
    );
    expect(res).toBeNull();
  });

  it("Caso 4: trecho desapareceu -> unresolved", () => {
    const text = "Dispositivo integralmente revogado.";
    const res = resolveHighlightRange(text, makeHighlight(), "v2");
    expect(res).toBeNull();
  });
});

describe("buildHighlightSegments", () => {
  it("segmenta múltiplos grifos não sobrepostos em ordem", () => {
    const text = "Art. 1º Esta lei regula direitos e deveres.";
    const resolved = resolveDeviceHighlights(
      text,
      [
        makeHighlight({
          id: "h2",
          selectedText: "deveres",
          startOffset: 35,
          endOffset: 42,
          prefixText: "e ",
          suffixText: ".",
          color: "blue",
        }),
        makeHighlight({
          id: "h1",
          selectedText: "direitos",
          startOffset: 24,
          endOffset: 32,
          prefixText: "regula ",
          suffixText: " e",
          color: "yellow",
        }),
      ],
      "v1",
    );

    const segments = buildHighlightSegments(text, resolved);
    expect(segments.map((s) => s.text)).toEqual([
      "Art. 1º Esta lei regula ",
      "direitos",
      " e ",
      "deveres",
      ".",
    ]);
    expect(segments[1].highlight?.color).toBe("yellow");
    expect(segments[3].highlight?.color).toBe("blue");
  });
});

describe("validateHighlightInput", () => {
  it("rejeita cor inválida, seleção vazia e range invertido", () => {
    expect(
      validateHighlightInput({
        deviceId: "d1",
        deviceVersionId: "v1",
        selectedText: "Art",
        startOffset: 0,
        endOffset: 3,
        prefixText: "",
        suffixText: "",
        color: "orange",
      }).ok,
    ).toBe(false);

    expect(
      validateHighlightInput({
        deviceId: "d1",
        deviceVersionId: "v1",
        selectedText: "   ",
        startOffset: 0,
        endOffset: 3,
        prefixText: "",
        suffixText: "",
        color: "yellow",
      }).ok,
    ).toBe(false);

    expect(
      validateHighlightInput({
        deviceId: "d1",
        deviceVersionId: "v1",
        selectedText: "Art",
        startOffset: 5,
        endOffset: 3,
        prefixText: "",
        suffixText: "",
        color: "yellow",
      }).ok,
    ).toBe(false);
  });
});
