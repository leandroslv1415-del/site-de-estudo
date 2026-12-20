export const MAX_NOTE_LENGTH = 8000;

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
