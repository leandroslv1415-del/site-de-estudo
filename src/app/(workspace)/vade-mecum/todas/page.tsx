import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, SearchInput, Select } from "@/components/ui/controls";
import { NormCard } from "@/components/vade-mecum/norm-card";
import {
  CATALOG_SPECIES,
  fetchAllMainAreas,
  fetchCatalogNorms,
  fetchDidacticCategories,
} from "@/lib/vade-mecum/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Todo o Acervo · Vade Mecum",
  description:
    "Consulte todas as 1.428 normas do acervo legislativo com busca e filtros completos.",
};

interface SearchParams {
  q?: string;
  area?: string;
  category?: string;
  species?: string;
  status?: string;
  page?: string;
}

function buildAllHref(
  params: {
    q: string;
    area: string;
    category: string;
    species: string;
    status: string;
  },
  page: number,
): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.area && params.area !== "all") qs.set("area", params.area);
  if (params.category && params.category !== "all")
    qs.set("category", params.category);
  if (params.species && params.species !== "all")
    qs.set("species", params.species);
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `/vade-mecum/todas?${query}` : "/vade-mecum/todas";
}

export default async function VadeMecumAllNormsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const resolved = await searchParams;
  const q = resolved.q?.trim() ?? "";
  const area = resolved.area?.trim() || "all";
  const category = resolved.category?.trim() || "all";
  const species = resolved.species?.trim() || "all";
  const status = resolved.status?.trim() || "all";
  const parsedPage = Number(resolved.page ?? "1");
  const page =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  const [result, areas, categories] = await Promise.all([
    fetchCatalogNorms({ q, area, category, species, status, page, pageSize: 24 }),
    fetchAllMainAreas(),
    fetchDidacticCategories(),
  ]);

  const hasFilters = Boolean(
    q ||
      area !== "all" ||
      category !== "all" ||
      species !== "all" ||
      status !== "all",
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      <div>
        <Link
          href="/vade-mecum"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5!" />
          Voltar ao Vade Mecum
        </Link>
      </div>

      <header className="panel p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
            <Layers className="size-4!" />
            Acervo Integral
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Todo o acervo{" "}
            <span className="ml-1 text-base font-normal text-muted-foreground">
              ({result.totalCount.toLocaleString("pt-BR")}{" "}
              {result.totalCount === 1 ? "norma" : "normas"})
            </span>
          </h1>
        </div>

        <form
          key={buildAllHref({ q, area, category, species, status }, 1)}
          action="/vade-mecum/todas"
          method="get"
          className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_11rem_11rem_11rem_11rem_auto]"
        >
          <SearchInput
            name="q"
            defaultValue={q}
            placeholder="Busque por lei, código, sigla ou número"
            aria-label="Buscar normas"
          />
          <Select name="area" defaultValue={area} aria-label="Filtrar por área">
            <option value="all">Todas as áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.slug}>
                {a.name}
              </option>
            ))}
          </Select>
          <Select
            name="category"
            defaultValue={category}
            aria-label="Filtrar por categoria didática"
          >
            <option value="all">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            name="species"
            defaultValue={species}
            aria-label="Filtrar por espécie normativa"
          >
            <option value="all">Todas as espécies</option>
            {CATALOG_SPECIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select
            name="status"
            defaultValue={status}
            aria-label="Filtrar por status de validação"
          >
            <option value="all">Todos os status</option>
            <option value="official_metadata_linked">Metadados oficiais</option>
            <option value="unverified_against_official_sources">
              Não verificado
            </option>
          </Select>
          <div className="row gap-2">
            <Button type="submit">Filtrar</Button>
            {hasFilters ? (
              <Link
                href="/vade-mecum/todas"
                className="inline-flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium hover:bg-hover"
              >
                Limpar
              </Link>
            ) : null}
          </div>
        </form>
      </header>

      {result.items.length === 0 ? (
        <section className="panel p-8">
          <EmptyState>
            <p className="text-base font-medium text-foreground">
              Nenhuma norma encontrada
            </p>
            <p className="text-sm text-center max-w-md">
              Tente ajustar os termos de busca ou remover alguns filtros.
            </p>
            {hasFilters ? (
              <Link
                href="/vade-mecum/todas"
                className="mt-2 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                Limpar filtros
              </Link>
            ) : null}
          </EmptyState>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="grid gap-3">
            {result.items.map((norm) => (
              <NormCard key={norm.id} norm={norm} />
            ))}
          </div>

          {result.totalPages > 1 ? (
            <nav
              aria-label="Paginação do acervo"
              className="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs text-muted-foreground">
                Página {result.page} de {result.totalPages} ·{" "}
                {result.totalCount.toLocaleString("pt-BR")} normas
              </span>
              <div className="row gap-2">
                {result.page > 1 ? (
                  <Link
                    href={buildAllHref(
                      { q, area, category, species, status },
                      result.page - 1,
                    )}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium hover:bg-hover"
                  >
                    <ChevronLeft className="size-4!" />
                    Anterior
                  </Link>
                ) : (
                  <span className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium text-disabled">
                    <ChevronLeft className="size-4!" />
                    Anterior
                  </span>
                )}

                {result.page < result.totalPages ? (
                  <Link
                    href={buildAllHref(
                      { q, area, category, species, status },
                      result.page + 1,
                    )}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium hover:bg-hover"
                  >
                    Próxima
                    <ChevronRight className="size-4!" />
                  </Link>
                ) : (
                  <span className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium text-disabled">
                    Próxima
                    <ChevronRight className="size-4!" />
                  </span>
                )}
              </div>
            </nav>
          ) : null}
        </section>
      )}
    </div>
  );
}
