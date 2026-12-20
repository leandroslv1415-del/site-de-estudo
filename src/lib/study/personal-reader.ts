import "server-only";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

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
}

/**
 * Carrega o estado pessoal do leitor (favorito da norma + notas da ocorrência ativa).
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
    };
  }

  const supabase = await createServerSupabaseClient(false);

  const [favRes, notesRes] = await Promise.all([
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
      : Promise.resolve({ data: [] as Array<{ id: string; device_id: string; content: string; updated_at: string }> }),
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

  return {
    authenticated: true,
    isFavorite: Boolean(favRes.data),
    notesByDeviceId,
  };
}
