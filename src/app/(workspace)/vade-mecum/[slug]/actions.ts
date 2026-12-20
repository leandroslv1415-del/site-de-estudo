"use server";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  mapStudyActionError,
  validateNoteContent,
} from "@/lib/study/validation";
import type { SavedDeviceNote } from "@/lib/study/personal-reader";

export async function toggleFavoriteNormAction(
  normId: string,
  nextFavorite: boolean,
): Promise<{ ok: true; isFavorite: boolean } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para favoritar normas." };
  }

  const supabase = await createServerSupabaseClient(true);

  if (nextFavorite) {
    const { error } = await supabase
      .from("user_favorite_norms")
      .upsert(
        { user_id: user.id, norm_id: normId },
        { onConflict: "user_id,norm_id", ignoreDuplicates: true },
      );

    if (error) {
      return { ok: false, error: mapStudyActionError(error.message) };
    }
    return { ok: true, isFavorite: true };
  }

  const { error } = await supabase
    .from("user_favorite_norms")
    .delete()
    .eq("user_id", user.id)
    .eq("norm_id", normId);

  if (error) {
    return { ok: false, error: mapStudyActionError(error.message) };
  }
  return { ok: true, isFavorite: false };
}

export async function upsertDeviceNoteAction(
  deviceId: string,
  rawContent: string,
): Promise<{ ok: true; note: SavedDeviceNote } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para salvar anotações." };
  }

  const validated = validateNoteContent(rawContent);
  if (!validated.ok) {
    return validated;
  }

  const supabase = await createServerSupabaseClient(true);
  const { data, error } = await supabase
    .from("user_device_notes")
    .upsert(
      {
        user_id: user.id,
        device_id: deviceId,
        content: validated.content,
      },
      { onConflict: "user_id,device_id" },
    )
    .select("id, device_id, content, updated_at")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapStudyActionError(error?.message ?? "unknown"),
    };
  }

  return {
    ok: true,
    note: {
      id: data.id,
      deviceId: data.device_id,
      content: data.content,
      updatedAt: data.updated_at,
    },
  };
}

export async function deleteDeviceNoteAction(
  deviceId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para excluir anotações." };
  }

  const supabase = await createServerSupabaseClient(true);
  const { error } = await supabase
    .from("user_device_notes")
    .delete()
    .eq("user_id", user.id)
    .eq("device_id", deviceId);

  if (error) {
    return { ok: false, error: mapStudyActionError(error.message) };
  }
  return { ok: true };
}
