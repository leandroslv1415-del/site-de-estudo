"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkX,
  Highlighter,
  NotebookPen,
  Scale,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/controls";
import { HIGHLIGHT_COLOR_META } from "@/lib/study/highlights";
import type {
  PaginatedSection,
  PersonalStudyHubData,
  StudyFavoriteItem,
  StudyHighlightItem,
  StudyNoteItem,
} from "@/lib/study/personal-hub";
import {
  loadMoreFavoritesAction,
  loadMoreHighlightsAction,
  loadMoreNotesAction,
  removeFavoriteFromHubAction,
} from "@/app/(workspace)/anotacoes/actions";

type HubTab = "todos" | "favoritos" | "anotacoes" | "grifos";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function PersonalStudyHub({
  initialData,
}: {
  initialData: PersonalStudyHubData;
}) {
  const [activeTab, setActiveTab] = useState<HubTab>("todos");
  const [favorites, setFavorites] = useState<
    PaginatedSection<StudyFavoriteItem>
  >(initialData.favorites);
  const [notes, setNotes] = useState<PaginatedSection<StudyNoteItem>>(
    initialData.notes,
  );
  const [highlights, setHighlights] = useState<
    PaginatedSection<StudyHighlightItem>
  >(initialData.highlights);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingNormId, setRemovingNormId] = useState<string | null>(null);
  const [isLoadingMore, startLoadTransition] = useTransition();

  const totalItems =
    favorites.totalCount + notes.totalCount + highlights.totalCount;

  const tabs: Array<{ id: HubTab; label: string; count?: number }> = [
    { id: "todos", label: "Todos", count: totalItems },
    { id: "favoritos", label: "Favoritos", count: favorites.totalCount },
    { id: "anotacoes", label: "Anotações", count: notes.totalCount },
    { id: "grifos", label: "Grifos", count: highlights.totalCount },
  ];

  async function handleRemoveFavorite(normId: string) {
    setActionError(null);
    setRemovingNormId(normId);
    const res = await removeFavoriteFromHubAction(normId);
    setRemovingNormId(null);

    if (!res.ok) {
      setActionError(res.error);
      return;
    }

    setFavorites((prev) => ({
      items: prev.items.filter((item) => item.normId !== normId),
      totalCount: Math.max(0, prev.totalCount - 1),
      hasMore: prev.hasMore,
    }));
  }

  function handleLoadMoreFavorites() {
    setActionError(null);
    startLoadTransition(async () => {
      const res = await loadMoreFavoritesAction(favorites.items.length);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      setFavorites((prev) => ({
        items: [...prev.items, ...res.page.items],
        totalCount: res.page.totalCount,
        hasMore: res.page.hasMore,
      }));
    });
  }

  function handleLoadMoreNotes() {
    setActionError(null);
    startLoadTransition(async () => {
      const res = await loadMoreNotesAction(notes.items.length);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      setNotes((prev) => ({
        items: [...prev.items, ...res.page.items],
        totalCount: res.page.totalCount,
        hasMore: res.page.hasMore,
      }));
    });
  }

  function handleLoadMoreHighlights() {
    setActionError(null);
    startLoadTransition(async () => {
      const res = await loadMoreHighlightsAction(highlights.items.length);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      setHighlights((prev) => ({
        items: [...prev.items, ...res.page.items],
        totalCount: res.page.totalCount,
        hasMore: res.page.hasMore,
      }));
    });
  }

  const showFavorites = activeTab === "todos" || activeTab === "favoritos";
  const showNotes = activeTab === "todos" || activeTab === "anotacoes";
  const showHighlights = activeTab === "todos" || activeTab === "grifos";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="panel p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Meus estudos
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Normas favoritas, anotações por dispositivo e grifos salvos no
              Vade Mecum.
            </p>
          </div>
          <Link
            href="/vade-mecum"
            className="inline-flex h-9 items-center gap-2 rounded-lg border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-hover"
          >
            <Scale className="size-4 text-primary" />
            Explorar Vade Mecum
          </Link>
        </div>

        <nav
          aria-label="Filtrar estudos pessoais"
          role="tablist"
          className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:bg-hover"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${
                      selected
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {actionError ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {actionError}
          </p>
        ) : null}
      </header>

      {totalItems === 0 && activeTab === "todos" ? (
        <section className="panel p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-foreground">
              Seu espaço de estudo está pronto
            </h2>
            <p className="text-sm text-muted-foreground">
              Enquanto lê qualquer norma no Vade Mecum, você pode construir sua
              base pessoal de consulta:
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-4 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <Bookmark className="size-4 text-primary" />
                Favoritar normas
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Marque códigos e leis principais para retornar a eles em um
                clique.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <NotebookPen className="size-4 text-primary" />
                Anotar dispositivos
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Registre comentários objetivos diretamente em artigos,
                parágrafos e incisos.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <Highlighter className="size-4 text-primary" />
                Grifar trechos
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Selecione trechos no texto legal e destaque com cores para
                revisão.
              </p>
            </div>
          </div>
          <div>
            <Link
              href="/vade-mecum"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Explorar Vade Mecum
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </section>
      ) : null}

      {showFavorites && (activeTab === "favoritos" || favorites.totalCount > 0) ? (
        <section aria-labelledby="hub-favorites-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2
              id="hub-favorites-heading"
              className="inline-flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Bookmark className="size-4 text-primary" />
              Favoritos ({favorites.totalCount})
            </h2>
          </div>

          {favorites.items.length === 0 ? (
            <div className="panel p-8">
              <EmptyState>
                <p className="text-sm font-medium text-foreground">
                  Você ainda não favoritou nenhuma norma.
                </p>
                <Link
                  href="/vade-mecum"
                  className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border bg-surface px-3 text-xs font-medium text-foreground hover:bg-hover"
                >
                  Explorar Vade Mecum
                </Link>
              </EmptyState>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {favorites.items.map((item) => (
                <article
                  key={item.normId}
                  className="panel flex flex-col justify-between gap-3 p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {item.norm.shortCode ? (
                        <span className="rounded bg-selected px-1.5 py-0.5 font-semibold text-primary">
                          {item.norm.shortCode}
                        </span>
                      ) : null}
                      <span>{item.norm.technicalLine}</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-foreground">
                      <Link href={item.href} className="hover:underline">
                        {item.norm.displayTitle}
                      </Link>
                    </h3>
                    {item.createdAt ? (
                      <p className="text-[11px] text-muted-foreground">
                        Favoritada em {formatShortDate(item.createdAt)}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Abrir no Reader
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                    <button
                      type="button"
                      disabled={removingNormId === item.normId}
                      onClick={() => handleRemoveFavorite(item.normId)}
                      aria-label={`Remover ${item.norm.displayTitle} dos favoritos`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <BookmarkX className="size-3.5" />
                      Remover
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {favorites.hasMore ? (
            <div className="pt-1">
              <Button
                variant="secondary"
                disabled={isLoadingMore}
                onClick={handleLoadMoreFavorites}
              >
                Carregar mais favoritos
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {showNotes && (activeTab === "anotacoes" || notes.totalCount > 0) ? (
        <section aria-labelledby="hub-notes-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2
              id="hub-notes-heading"
              className="inline-flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <NotebookPen className="size-4 text-primary" />
              Anotações ({notes.totalCount})
            </h2>
          </div>

          {notes.items.length === 0 ? (
            <div className="panel p-8">
              <EmptyState>
                <p className="text-sm font-medium text-foreground">
                  Suas anotações aparecerão aqui.
                </p>
                <Link
                  href="/vade-mecum"
                  className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border bg-surface px-3 text-xs font-medium text-foreground hover:bg-hover"
                >
                  Explorar Vade Mecum
                </Link>
              </EmptyState>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {notes.items.map((item) => (
                <article
                  key={item.id}
                  className="panel flex flex-col justify-between gap-3 p-4"
                >
                  <div className="space-y-2">
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {item.content}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {item.deviceReference}
                      </span>
                      <span aria-hidden>·</span>
                      {item.norm.shortCode ? (
                        <span className="rounded bg-selected px-1.5 py-0.5 font-semibold text-primary">
                          {item.norm.shortCode}
                        </span>
                      ) : null}
                      <span className="truncate">{item.norm.displayTitle}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="text-[11px] text-muted-foreground">
                      Atualizada em {formatShortDate(item.updatedAt)}
                    </span>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Abrir no Reader
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {notes.hasMore ? (
            <div className="pt-1">
              <Button
                variant="secondary"
                disabled={isLoadingMore}
                onClick={handleLoadMoreNotes}
              >
                Carregar mais anotações
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {showHighlights && (activeTab === "grifos" || highlights.totalCount > 0) ? (
        <section aria-labelledby="hub-highlights-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2
              id="hub-highlights-heading"
              className="inline-flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Highlighter className="size-4 text-primary" />
              Grifos ({highlights.totalCount})
            </h2>
          </div>

          {highlights.items.length === 0 ? (
            <div className="panel p-8">
              <EmptyState>
                <p className="text-sm font-medium text-foreground">
                  Seus grifos aparecerão aqui.
                </p>
                <Link
                  href="/vade-mecum"
                  className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border bg-surface px-3 text-xs font-medium text-foreground hover:bg-hover"
                >
                  Explorar Vade Mecum
                </Link>
              </EmptyState>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {highlights.items.map((item) => {
                const colorMeta = HIGHLIGHT_COLOR_META[item.color];
                return (
                  <article
                    key={item.id}
                    className="panel flex flex-col justify-between gap-3 p-4"
                  >
                    <div className="space-y-2.5">
                      <blockquote
                        className={`rounded-r-md border-l-4 border-primary/50 px-3 py-2 text-sm leading-relaxed text-foreground ${colorMeta.bgClass}`}
                      >
                        {item.selectedText}
                      </blockquote>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {item.deviceReference}
                        </span>
                        <span aria-hidden>·</span>
                        {item.norm.shortCode ? (
                          <span className="rounded bg-selected px-1.5 py-0.5 font-semibold text-primary">
                            {item.norm.shortCode}
                          </span>
                        ) : null}
                        <span className="truncate">
                          {item.norm.displayTitle}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-0.5 text-muted-foreground">
                          <span
                            aria-hidden="true"
                            className={`size-2.5 rounded-full border ${colorMeta.swatchClass}`}
                          />
                          Cor: {colorMeta.label}
                        </span>
                        {item.isPreviousVersion ? (
                          <span className="rounded-md bg-warning/15 px-2 py-0.5 font-medium text-warning">
                            Criado em versão anterior
                          </span>
                        ) : null}
                        {item.isUnresolved ? (
                          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                            Trecho pode ter sido alterado
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                      <span className="text-[11px] text-muted-foreground">
                        Grifado em {formatShortDate(item.createdAt)}
                      </span>
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        Abrir no Reader
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {highlights.hasMore ? (
            <div className="pt-1">
              <Button
                variant="secondary"
                disabled={isLoadingMore}
                onClick={handleLoadMoreHighlights}
              >
                Carregar mais grifos
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
