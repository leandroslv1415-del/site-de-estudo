import type { Metadata } from "next";
import { codes } from "@/lib/vade-mecum/codes";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  EmptyState,
  SearchInput,
  Select,
} from "@/components/ui/controls";
import {
  CATALOG_SPECIES,
  fetchCatalogNorms,
  type CatalogNormItem,
} from "@/lib/vade-mecum/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Vade Mecum · Catálogo Legislativo",
  description:
    "Pesquise normas do acervo legislativo, consulte metadados oficiais e acesse a leitura hierárquica.",
};

interface SearchParams {
  q?: string;
  species?: string;
  status?: string;
  page?: string;
}

function buildPageHref(
  params: { q: string; species: string; status: string },
  page: number,
): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.species && params.species !== "all")
    qs.set("species", params.species);
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `/vade-mecum?${query}` : "/vade-mecum";
}

function formatNormSubline(norm: CatalogNormItem): string {
  const parts = [norm.species];
  if (norm.number) parts.push(`nº ${norm.number}`);
  if (norm.year) parts.push(`de ${norm.year}`);
  return parts.join(" ");
}

export default async function VadeMecumCatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const resolved = await searchParams;
  const q = resolved.q?.trim() ?? "";
  const species = resolved.species?.trim() || "all";
  const status = resolved.status?.trim() || "all";
  const parsedPage = Number(resolved.page ?? "1");
  const page =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  const result = await fetchCatalogNorms({
    q,
    species,
    status,
    page,
    pageSize: 24,
  });

  const hasFilters = Boolean(q || species !== "all" || status !== "all");

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-6 sm:px-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Vade Mecum</h1>
        <form
          key={buildPageHref({ q, species, status }, 1)}
          action="/vade-mecum"
          method="get"
          className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_13rem_13rem_auto]"
        >
          <SearchInput
            name="q"
            defaultValue={q}
            placeholder="Nome, sigla, número, ano ou ementa"
            aria-label="Buscar normas"
          />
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
                href="/vade-mecum"
                className="inline-flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium hover:bg-hover"
              >
                Limpar
              </Link>
            ) : null}
          </div>
        </form>
      </header>

      {!hasFilters && page === 1 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold tracking-tight">
            Principais Códigos e Leis
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {codes.map(([short, name, slug]) => (
              <Link
                key={slug}
                prefetch={false}
                href={"/vade-mecum/" + slug}
                className="group rounded-xl border bg-surface p-4 hover:border-primary hover:bg-selected transition-colors"
              >
                <span className="flex items-center justify-between">
                  <span className="rounded-md bg-selected px-2 py-1 text-sm font-bold text-primary">
                    {short}
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
                </span>
                <span className="mt-3 block text-sm font-medium">{name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">
          Catálogo{" "}
          <span className="ml-1 text-sm font-normal text-muted-foreground">
            {result.totalCount.toLocaleString("pt-BR")}{" "}
            {result.totalCount === 1 ? "resultado" : "resultados"}
          </span>
        </h2>
        <nav aria-label="Espécies normativas" className="flex flex-wrap gap-2">
          {[
            ["all", "Todas"],
            ["Lei", "Leis ordinárias"],
            ["Lei Complementar", "Leis complementares"],
            ["Decreto-Lei", "Decretos-lei"],
            ["Decreto", "Decretos"],
            ["Emenda Constitucional", "Emendas constitucionais"],
          ].map(([value, label]) => (
            <Link
              key={value}
              href={buildPageHref({ q, species: value, status }, 1)}
              aria-current={species === value ? "page" : undefined}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-hover aria-[current]:bg-selected aria-[current]:text-primary aria-[current]:border-primary"
            >
              {species === value && <Check className="size-4" />}
              {label}
            </Link>
          ))}
        </nav>
      </section>
      {result.items.length === 0 ? (
        <section className="panel p-8">
          <EmptyState>
            <p className="text-base font-medium text-foreground">
              Nenhuma norma encontrada
            </p>
            <p className="text-sm text-center max-w-md">
              Tente ajustar os termos de busca, remover filtros de espécie ou
              consultar pelo número sem pontos.
            </p>
            {hasFilters ? (
              <Link
                href="/vade-mecum"
                className="mt-2 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                Ver todo o catálogo
              </Link>
            ) : null}
          </EmptyState>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="grid gap-3">
            {result.items.map((norm) => {
              const isLinked =
                norm.validation_status === "official_metadata_linked";
              const officialUrl =
                norm.official_identifiers?.senado?.url_documento ?? null;
              const displayTitle =
                codes.find((code) => code[2] === norm.canonical_slug)?.[1] ||
                norm.official_identifiers?.senado?.norma_nome ||
                norm.title;

              return (
                <article
                  key={norm.id}
                  className="panel p-5 transition-colors hover:bg-hover/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {formatNormSubline(norm)}
                        </span>
                        {norm.popular_name ? (
                          <>
                            <span aria-hidden>·</span>
                            <span>{norm.popular_name}</span>
                          </>
                        ) : null}
                      </div>

                      <h2 className="text-base sm:text-lg font-semibold tracking-tight">
                        <Link
                          href={`/vade-mecum/${norm.canonical_slug}`}
                          className="hover:text-primary focus-visible:underline"
                        >
                          {displayTitle}
                        </Link>
                      </h2>

                      {norm.ementa ? (
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          {norm.ementa}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isLinked ? (
                        <Badge>
                          <span className="row gap-1">
                            <CheckCircle2 className="size-3.5! text-success" />
                            Metadados oficiais
                          </span>
                        </Badge>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium text-muted-foreground">
                          <Clock3 className="size-3.5!" />
                          Não verificado
                        </span>
                      )}

                      {officialUrl ? (
                        <a
                          href={officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
                          title="Abrir referência oficial no Normas.leg.br"
                        >
                          Fonte
                          <ExternalLink className="size-3!" />
                        </a>
                      ) : null}

                      <Link
                        href={`/vade-mecum/${norm.canonical_slug}`}
                        className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90"
                      >
                        Ler norma
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {result.totalPages > 1 ? (
            <nav
              aria-label="Paginação do catálogo"
              className="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs text-muted-foreground">
                Página {result.page} de {result.totalPages} ·{" "}
                {result.totalCount.toLocaleString("pt-BR")} normas
              </span>
              <div className="row gap-2">
                {result.page > 1 ? (
                  <Link
                    href={buildPageHref(
                      { q, species, status },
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
                    href={buildPageHref(
                      { q, species, status },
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
