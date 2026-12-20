"use server";

import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  HUB_PAGE_SIZE,
  fetchPersonalFavoritesPage,
  fetchPersonalHighlightsPage,
  fetchPersonalNotesPage,
  type PaginatedSection,
  type StudyFavoriteItem,
  type StudyHighlightItem,
  type StudyNoteItem,
} from "@/lib/study/personal-hub";
import { mapStudyActionError } from "@/lib/study/validation";

export async function removeFavoriteFromHubAction(
  normId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Sua sessão expirou. Entre novamente." };
  }

  const supabase = await createServerSupabaseClient(true);
  const { error } = await supabase
    .from("user_favorite_norms")
    .delete()
    .eq("user_id", user.id)
    .eq("norm_id", normId);

  if (error) {
    return { ok: false, error: mapStudyActionError(error.message) };
  }

  return { ok: true };
}

export async function loadMoreFavoritesAction(
  offset: number,
): Promise<
  | { ok: true; page: PaginatedSection<StudyFavoriteItem> }
  | { ok: false; error: string }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Sua sessão expirou. Entre novamente." };
  }
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  const page = await fetchPersonalFavoritesPage(safeOffset, HUB_PAGE_SIZE);
  return { ok: true, page };
}

export async function loadMoreNotesAction(
  offset: number,
): Promise<
  | { ok: true; page: PaginatedSection<StudyNoteItem> }
  | { ok: false; error: string }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Sua sessão expirou. Entre novamente." };
  }
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  const page = await fetchPersonalNotesPage(safeOffset, HUB_PAGE_SIZE);
  return { ok: true, page };
}

export async function loadMoreHighlightsAction(
  offset: number,
): Promise<
  | { ok: true; page: PaginatedSection<StudyHighlightItem> }
  | { ok: false; error: string }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: "Sua sessão expirou. Entre novamente." };
  }
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  const page = await fetchPersonalHighlightsPage(safeOffset, HUB_PAGE_SIZE);
  return { ok: true, page };
}
