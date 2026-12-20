import { isValidHighlightColor, type HighlightColor } from "@/lib/study/highlights";

export const MAX_NOTE_LENGTH = 8000;
export const MAX_HIGHLIGHT_LENGTH = 4000;

export interface HighlightInput {
  deviceId: string;
  deviceVersionId: string;
  selectedText: string;
  startOffset: number;
  endOffset: number;
  prefixText: string;
  suffixText: string;
  color: string;
}

export function validateHighlightInput(
  input: HighlightInput,
):
  | {
      ok: true;
      data: Omit<HighlightInput, "color"> & { color: HighlightColor };
    }
  | { ok: false; error: string } {
  if (!input.deviceId || !input.deviceVersionId) {
    return { ok: false, error: "Dispositivo ou versão inválidos." };
  }
  if (!isValidHighlightColor(input.color)) {
    return { ok: false, error: "Cor de grifo inválida." };
  }
  if (!input.selectedText.trim()) {
    return { ok: false, error: "Selecione um trecho válido para grifar." };
  }
  if (input.selectedText.length > MAX_HIGHLIGHT_LENGTH) {
    return {
      ok: false,
      error: `O grifo excede o limite de ${MAX_HIGHLIGHT_LENGTH.toLocaleString("pt-BR")} caracteres.`,
    };
  }
  if (
    !Number.isInteger(input.startOffset) ||
    !Number.isInteger(input.endOffset) ||
    input.startOffset < 0 ||
    input.endOffset <= input.startOffset
  ) {
    return { ok: false, error: "Intervalo de seleção inválido." };
  }
  return {
    ok: true,
    data: {
      ...input,
      prefixText: input.prefixText.slice(-120),
      suffixText: input.suffixText.slice(0, 120),
      color: input.color,
    },
  };
}

export function validateNoteContent(
  rawContent: string,
): { ok: true; content: string } | { ok: false; error: string } {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    return { ok: false, error: "Escreva uma anotação antes de salvar." };
  }
  if (rawContent.length > MAX_NOTE_LENGTH) {
    return {
      ok: false,
      error: `A anotação excede o limite de ${MAX_NOTE_LENGTH.toLocaleString("pt-BR")} caracteres.`,
    };
  }
  return { ok: true, content: rawContent };
}

export function mapStudyActionError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("row-level security") || lower.includes("permission")) {
    return "Sua sessão expirou. Entre novamente para continuar.";
  }
  if (lower.includes("foreign key")) {
    return "Norma ou dispositivo não encontrado.";
  }
  if (lower.includes("check constraint")) {
    return "Conteúdo inválido ou acima do limite permitido.";
  }
  return "Não foi possível salvar no momento. Tente novamente.";
}
