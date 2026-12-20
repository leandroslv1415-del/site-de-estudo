"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toggleFavoriteNormAction } from "@/app/(workspace)/vade-mecum/[slug]/actions";

export function FavoriteNormButton({
  normId,
  normSlug,
  initialIsFavorite,
  isAuthenticated,
}: {
  normId: string;
  normSlug: string;
  initialIsFavorite: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    setError(null);

    if (!isAuthenticated) {
      router.push(
        `/entrar?next=${encodeURIComponent(`/vade-mecum/${normSlug}`)}`,
      );
      return;
    }

    const next = !isFavorite;
    setIsFavorite(next);

    startTransition(async () => {
      const res = await toggleFavoriteNormAction(normId, next);
      if (!res.ok) {
        setIsFavorite(!next);
        setError(res.error);
        return;
      }
      setIsFavorite(res.isFavorite);
      router.refresh();
    });
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-pressed={isFavorite}
        aria-label={
          isFavorite ? "Remover norma dos favoritos" : "Favoritar norma"
        }
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
          isFavorite
            ? "bg-selected border-primary text-primary"
            : "bg-surface text-foreground hover:bg-hover"
        }`}
      >
        <Bookmark
          className="size-3.5!"
          fill={isFavorite ? "currentColor" : "none"}
        />
        {isFavorite ? "Favoritada" : "Favoritar"}
      </button>
      {error ? (
        <span role="alert" className="text-[11px] text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  );
}
