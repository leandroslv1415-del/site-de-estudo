import { describe, expect, it } from "vitest";
import {
  MAX_NOTE_LENGTH,
  mapStudyActionError,
  validateNoteContent,
} from "@/lib/study/validation";

describe("validateNoteContent", () => {
  it("rejeita nota vazia ou só com espaços", () => {
    expect(validateNoteContent("")).toEqual({
      ok: false,
      error: "Escreva uma anotação antes de salvar.",
    });
    expect(validateNoteContent("   \n\t ")).toEqual({
      ok: false,
      error: "Escreva uma anotação antes de salvar.",
    });
  });

  it("rejeita nota acima do limite de 8.000 caracteres", () => {
    const tooLong = "a".repeat(MAX_NOTE_LENGTH + 1);
    const res = validateNoteContent(tooLong);
    expect(res.ok).toBe(false);
  });

  it("aceita nota válida até 8.000 caracteres", () => {
    const valid = "a".repeat(MAX_NOTE_LENGTH);
    expect(validateNoteContent(valid)).toEqual({ ok: true, content: valid });
  });
});

describe("mapStudyActionError", () => {
  it("mapeia erros técnicos para mensagens amigáveis", () => {
    expect(mapStudyActionError("violates row-level security policy")).toContain(
      "sessão expirou",
    );
    expect(mapStudyActionError("violates foreign key constraint")).toContain(
      "não encontrado",
    );
  });
});
