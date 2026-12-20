"use server";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  mapStudyActionError,
  validateHighlightInput,
  validateNoteContent,
  type HighlightInput,
} from "@/lib/study/validation";
import {
  hasRangeOverlap,
  isValidHighlightColor,
  type HighlightColor,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";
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

export async function createHighlightAction(
  input: HighlightInput,
): Promise<
  { ok: true; highlight: SavedDeviceHighlight } | { ok: false; error: string }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para salvar grifos." };
  }

  const validated = validateHighlightInput(input);
  if (!validated.ok) {
    return validated;
  }

  const { data } = validated;
  const supabase = await createServerSupabaseClient(true);

  const { data: versionRow, error: versionError } = await supabase
    .from("legal_device_versions")
    .select("id, device_id, text_content")
    .eq("id", data.deviceVersionId)
    .eq("device_id", data.deviceId)
    .maybeSingle();

  if (versionError || !versionRow) {
    return { ok: false, error: "Dispositivo ou versão não encontrado." };
  }

  const fullText = versionRow.text_content ?? "";
  if (
    data.endOffset > fullText.length ||
    fullText.slice(data.startOffset, data.endOffset) !== data.selectedText
  ) {
    return {
      ok: false,
      error:
        "O trecho selecionado não corresponde ao texto atual do dispositivo.",
    };
  }

  const { data: existingRows, error: existingError } = await supabase
    .from("user_device_highlights")
    .select("id, start_offset, end_offset")
    .eq("user_id", user.id)
    .eq("device_id", data.deviceId);

  if (existingError) {
    return { ok: false, error: mapStudyActionError(existingError.message) };
  }

  const overlaps = (existingRows ?? []).some((row) =>
    hasRangeOverlap(
      row.start_offset,
      row.end_offset,
      data.startOffset,
      data.endOffset,
    ),
  );
  if (overlaps) {
    return {
      ok: false,
      error: "Já existe um grifo sobreposto neste trecho.",
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("user_device_highlights")
    .insert({
      user_id: user.id,
      device_id: data.deviceId,
      device_version_id: data.deviceVersionId,
      selected_text: data.selectedText,
      start_offset: data.startOffset,
      end_offset: data.endOffset,
      prefix_text: data.prefixText,
      suffix_text: data.suffixText,
      color: data.color,
    })
    .select(
      "id, device_id, device_version_id, selected_text, start_offset, end_offset, prefix_text, suffix_text, color",
    )
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      error: mapStudyActionError(insertError?.message ?? "unknown"),
    };
  }

  return {
    ok: true,
    highlight: {
      id: inserted.id,
      deviceId: inserted.device_id,
      deviceVersionId: inserted.device_version_id,
      selectedText: inserted.selected_text,
      startOffset: inserted.start_offset,
      endOffset: inserted.end_offset,
      prefixText: inserted.prefix_text ?? "",
      suffixText: inserted.suffix_text ?? "",
      color: isValidHighlightColor(inserted.color) ? inserted.color : "yellow",
    },
  };
}

export async function updateHighlightColorAction(
  highlightId: string,
  color: string,
): Promise<
  { ok: true; id: string; color: HighlightColor } | { ok: false; error: string }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para atualizar grifos." };
  }

  if (!isValidHighlightColor(color)) {
    return { ok: false, error: "Cor de grifo inválida." };
  }

  const supabase = await createServerSupabaseClient(true);
  const { data, error } = await supabase
    .from("user_device_highlights")
    .update({ color })
    .eq("id", highlightId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: error
        ? mapStudyActionError(error.message)
        : "Grifo não encontrado.",
    };
  }

  return { ok: true, id: data.id, color };
}

export async function deleteHighlightAction(
  highlightId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Entre na sua conta para remover grifos." };
  }

  const supabase = await createServerSupabaseClient(true);
  const { error } = await supabase
    .from("user_device_highlights")
    .delete()
    .eq("id", highlightId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: mapStudyActionError(error.message) };
  }

  return { ok: true };
}
