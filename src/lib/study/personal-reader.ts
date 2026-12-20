import "server-only";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  isValidHighlightColor,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";

export interface SavedDeviceNote {
  id: string;
  deviceId: string;
  content: string;
  updatedAt: string;
}

export interface PersonalReaderState {
  authenticated: boolean;
  isFavorite: boolean;
  notesByDeviceId: Record<string, SavedDeviceNote>;
  highlightsByDeviceId: Record<string, SavedDeviceHighlight[]>;
}

/**
 * Carrega o estado pessoal do leitor (favorito da norma, notas e grifos da ocorrência ativa).
 * Para visitantes anônimos, não executa nenhuma query às tabelas pessoais.
 */
export async function fetchPersonalReaderState(
  normId: string,
  occurrenceId: string | null,
): Promise<PersonalReaderState> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      authenticated: false,
      isFavorite: false,
      notesByDeviceId: {},
      highlightsByDeviceId: {},
    };
  }

  const supabase = await createServerSupabaseClient(false);

  const [favRes, notesRes, highlightsRes] = await Promise.all([
    supabase
      .from("user_favorite_norms")
      .select("norm_id")
      .eq("norm_id", normId)
      .maybeSingle(),
    occurrenceId
      ? supabase
          .from("user_device_notes")
          .select(
            "id, device_id, content, updated_at, legal_devices!inner(occurrence_id)",
          )
          .eq("legal_devices.occurrence_id", occurrenceId)
      : Promise.resolve({
          data: [] as Array<{
            id: string;
            device_id: string;
            content: string;
            updated_at: string;
          }>,
        }),
    occurrenceId
      ? supabase
          .from("user_device_highlights")
          .select(
            "id, device_id, device_version_id, selected_text, start_offset, end_offset, prefix_text, suffix_text, color, legal_devices!inner(occurrence_id)",
          )
          .eq("legal_devices.occurrence_id", occurrenceId)
          .order("start_offset", { ascending: true })
      : Promise.resolve({
          data: [] as Array<{
            id: string;
            device_id: string;
            device_version_id: string | null;
            selected_text: string;
            start_offset: number;
            end_offset: number;
            prefix_text: string | null;
            suffix_text: string | null;
            color: string;
          }>,
        }),
  ]);

  const notesByDeviceId: Record<string, SavedDeviceNote> = {};
  for (const row of notesRes.data ?? []) {
    notesByDeviceId[row.device_id] = {
      id: row.id,
      deviceId: row.device_id,
      content: row.content,
      updatedAt: row.updated_at,
    };
  }

  const highlightsByDeviceId: Record<string, SavedDeviceHighlight[]> = {};
  for (const row of highlightsRes.data ?? []) {
    const list = highlightsByDeviceId[row.device_id] ?? [];
    list.push({
      id: row.id,
      deviceId: row.device_id,
      deviceVersionId: row.device_version_id,
      selectedText: row.selected_text,
      startOffset: row.start_offset,
      endOffset: row.end_offset,
      prefixText: row.prefix_text ?? "",
      suffixText: row.suffix_text ?? "",
      color: isValidHighlightColor(row.color) ? row.color : "yellow",
    });
    highlightsByDeviceId[row.device_id] = list;
  }

  return {
    authenticated: true,
    isFavorite: Boolean(favRes.data),
    notesByDeviceId,
    highlightsByDeviceId,
  };
}
