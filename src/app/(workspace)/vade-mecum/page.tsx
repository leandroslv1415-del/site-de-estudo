import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Layers,
  Scale,
  ScrollText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, SearchInput } from "@/components/ui/controls";
import {
  NormCard,
  formatNormTechnicalLine,
  getNormDisplayTitle,
} from "@/components/vade-mecum/norm-card";
import { fetchCatalogNorms, fetchHomeHubData } from "@/lib/vade-mecum/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Vade Mecum · CódigoBase",
  description:
    "Busque por lei, código, sigla ou número, explore por área do Direito ou navegue pelas coleções legislativas.",
};

interface SearchParams {
  q?: string;
  page?: string;
}

const COLLECTIONS = [
  {
    slug: "constituicao",
    title: "Constituição",
    description: "Constituição Federal, ADCT e Emendas Constitucionais",
    icon: Landmark,
  },
  {
    slug: "codigos",
    title: "Códigos",
    description: "Códigos estruturantes do ordenamento brasileiro",
    icon: Scale,
  },
  {
    slug: "estatutos",
    title: "Estatutos",
    description: "Marcos legais protetivos e estatutos especiais",
    icon: BookMarked,
  },
  {
    slug: "consolidacoes",
    title: "Consolidações",
    description: "Consolidações legislativas como a CLT",
    icon: ScrollText,
  },
] as const;

export default async function VadeMecumHomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const resolved = await searchParams;
  const q = resolved.q?.trim() ?? "";
  const parsedPage = Number(resolved.page ?? "1");
  const page =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  if (q) {
    const result = await fetchCatalogNorms({ q, page, pageSize: 24 });

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        <header className="panel p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Vade Mecum
            </h1>
            <Link
              href="/vade-mecum"
              className="text-xs font-medium text-primary hover:underline"
            >
              Voltar ao início
            </Link>
          </div>
          <form
            action="/vade-mecum"
            method="get"
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <div className="flex-1 min-w-0">
              <SearchInput
                name="q"
                defaultValue={q}
                placeholder="Busque por lei, código, sigla ou número"
                aria-label="Buscar normas"
              />
            </div>
            <div className="row gap-2">
              <Button type="submit">Buscar</Button>
              <Link
                href={`/vade-mecum/todas?q=${encodeURIComponent(q)}`}
                className="inline-flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium hover:bg-hover"
              >
                Filtrar em todo o acervo
              </Link>
            </div>
          </form>
        </header>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Resultados para &ldquo;{q}&rdquo;{" "}
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                ({result.totalCount.toLocaleString("pt-BR")})
              </span>
            </h2>
          </div>

          {result.items.length === 0 ? (
            <section className="panel p-8">
              <EmptyState>
                <p className="text-base font-medium text-foreground">
                  Nenhuma norma encontrada
                </p>
                <p className="text-sm text-center max-w-md">
                  Tente buscar pela sigla (ex.: CDC, CC, ECA), pelo número (ex.:
                  8078) ou explore pelas áreas e coleções.
                </p>
                <Link
                  href="/vade-mecum"
                  className="mt-2 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Voltar ao Vade Mecum
                </Link>
              </EmptyState>
            </section>
          ) : (
            <>
              <div className="grid gap-3">
                {result.items.map((norm) => (
                  <NormCard key={norm.id} norm={norm} />
                ))}
              </div>

              {result.totalPages > 1 ? (
                <nav
                  aria-label="Paginação dos resultados"
                  className="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="text-xs text-muted-foreground">
                    Página {result.page} de {result.totalPages} ·{" "}
                    {result.totalCount.toLocaleString("pt-BR")} resultados
                  </span>
                  <div className="row gap-2">
                    {result.page > 1 ? (
                      <Link
                        href={`/vade-mecum?q=${encodeURIComponent(q)}&page=${result.page - 1}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium hover:bg-hover"
                      >
                        <ChevronLeft className="size-4!" />
                        Anterior
                      </Link>
                    ) : null}
                    {result.page < result.totalPages ? (
                      <Link
                        href={`/vade-mecum?q=${encodeURIComponent(q)}&page=${result.page + 1}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium hover:bg-hover"
                      >
                        Próxima
                        <ChevronRight className="size-4!" />
                      </Link>
                    ) : null}
                  </div>
                </nav>
              ) : null}
            </>
          )}
        </section>
      </div>
    );
  }

  const { highlights, featuredAreas, totalMainAreas } = await fetchHomeHubData();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-8">
      {/* 1. Busca legislativa principal */}
      <header className="panel p-6 sm:p-8 bg-sky/40">
        <div className="max-w-3xl space-y-2">
          <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
            <BookOpen className="size-4!" />
            Vade Mecum
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Legislação Brasileira para Estudo
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Encontre códigos, estatutos e leis por nome popular, sigla, número ou
            área do Direito.
          </p>
        </div>

        <form
          action="/vade-mecum"
          method="get"
          className="mt-5 flex flex-col gap-2 sm:flex-row"
        >
          <div className="flex-1 min-w-0">
            <SearchInput
              name="q"
              placeholder="Busque por lei, código, sigla ou número"
              aria-label="Buscar normas"
            />
          </div>
          <Button type="submit">Buscar</Button>
        </form>
      </header>

      {/* 2. Principais normas (destaques aprovados do banco) */}
      {highlights.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Principais normas
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            {highlights.map(({ norm }) => {
              const shortCode = norm.editorial?.short_code;
              const title = getNormDisplayTitle(norm);
              const tech = formatNormTechnicalLine(norm);
              return (
                <Link
                  key={norm.id}
                  prefetch={false}
                  href={`/vade-mecum/${norm.canonical_slug}`}
                  className="group rounded-xl border bg-surface p-4 hover:border-primary hover:bg-selected transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {shortCode ? (
                        <span className="rounded-md bg-selected px-2 py-1 text-xs font-bold text-primary">
                          {shortCode}
                        </span>
                      ) : (
                        <span />
                      )}
                      <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <div className="mt-3 text-sm font-semibold leading-snug text-foreground">
                      {title}
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    {tech}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 3. Explore por área do Direito */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">
            Explore por área do Direito
          </h2>
          <Link
            href="/vade-mecum/areas"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver todas as áreas ({totalMainAreas})
            <ArrowRight className="size-4!" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featuredAreas.map((area) => (
            <Link
              key={area.id}
              href={`/vade-mecum/areas/${area.slug}`}
              className="group rounded-xl border bg-surface p-4 hover:border-primary hover:bg-hover/50 transition-colors flex items-center justify-between gap-3"
            >
              <span className="text-sm font-medium text-foreground group-hover:text-primary">
                {area.name}
              </span>
              <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Coleções legislativas */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Coleções legislativas
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLLECTIONS.map((col) => {
            const Icon = col.icon;
            return (
              <Link
                key={col.slug}
                href={`/vade-mecum/colecoes/${col.slug}`}
                className="group rounded-xl border bg-surface p-5 hover:border-primary hover:bg-hover/50 transition-colors space-y-2"
              >
                <div className="row justify-between text-primary">
                  <Icon className="size-5!" />
                  <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
                </div>
                <div className="text-base font-semibold text-foreground">
                  {col.title}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {col.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Todo o acervo */}
      <section className="panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="row text-sm font-semibold text-foreground">
            <Layers className="size-4! text-primary" />
            Todo o acervo legislativo
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Consulte todas as 1.428 normas com filtros por área, categoria
            didática, espécie normativa e status de validação.
          </p>
        </div>
        <Link
          href="/vade-mecum/todas"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Explorar todo o acervo
          <ArrowRight className="size-4!" />
        </Link>
      </section>
    </div>
  );
}
