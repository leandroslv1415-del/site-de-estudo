import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, SearchInput } from "@/components/ui/controls";
import { NormCard } from "@/components/vade-mecum/norm-card";
import { fetchCollectionDetail } from "@/lib/vade-mecum/queries";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ colecao: string }>;
}): Promise<Metadata> {
  const { colecao } = await params;
  const detail = await fetchCollectionDetail(colecao);
  if (!detail) return { title: "Coleção não encontrada · Vade Mecum" };
  return {
    title: `${detail.title} · Vade Mecum`,
    description: detail.description,
  };
}

export default async function VadeMecumCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ colecao: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { colecao } = await params;
  const resolved = await searchParams;
  const q = resolved.q?.trim() ?? "";
  const parsedPage = Number(resolved.page ?? "1");
  const page =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  const detail = await fetchCollectionDetail(colecao, q, page);
  if (!detail) {
    notFound();
  }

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

      <header className="panel p-6 sm:p-8 space-y-2">
        <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
          <Landmark className="size-4!" />
          Coleção Legislativa
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          {detail.title}
        </h1>
        <p className="text-sm text-muted-foreground">{detail.description}</p>
      </header>

      {detail.kind === "constituicao" ? (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight">
              Texto Constitucional e ADCT
            </h2>
            <div className="grid gap-3">
              {detail.mainItems.map((norm) => (
                <NormCard key={norm.id} norm={norm} />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight">
                Emendas Constitucionais{" "}
                <span className="ml-1 text-sm font-normal text-muted-foreground">
                  ({detail.totalAmendments})
                </span>
              </h2>
              <form
                action="/vade-mecum/colecoes/constituicao"
                method="get"
                className="flex gap-2 w-full sm:w-auto"
              >
                <div className="flex-1 sm:w-64">
                  <SearchInput
                    name="q"
                    defaultValue={q}
                    placeholder="Filtrar emenda por nº ou ano"
                    aria-label="Filtrar Emendas Constitucionais"
                  />
                </div>
                <Button type="submit">Filtrar</Button>
              </form>
            </div>

            {detail.amendments.length === 0 ? (
              <section className="panel p-8">
                <EmptyState>
                  <p className="text-sm">Nenhuma emenda encontrada.</p>
                </EmptyState>
              </section>
            ) : (
              <>
                <div className="grid gap-3">
                  {detail.amendments.map((norm) => (
                    <NormCard key={norm.id} norm={norm} />
                  ))}
                </div>
                {detail.totalPages > 1 ? (
                  <nav
                    aria-label="Paginação de emendas"
                    className="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-xs text-muted-foreground">
                      Página {detail.page} de {detail.totalPages}
                    </span>
                    <div className="row gap-2">
                      {detail.page > 1 ? (
                        <Link
                          href={`/vade-mecum/colecoes/constituicao?${new URLSearchParams({ ...(q ? { q } : {}), page: String(detail.page - 1) }).toString()}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-medium hover:bg-hover"
                        >
                          <ChevronLeft className="size-4!" />
                          Anterior
                        </Link>
                      ) : null}
                      {detail.page < detail.totalPages ? (
                        <Link
                          href={`/vade-mecum/colecoes/constituicao?${new URLSearchParams({ ...(q ? { q } : {}), page: String(detail.page + 1) }).toString()}`}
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
      ) : detail.items.length === 0 ? (
        <section className="panel p-8">
          <EmptyState>
            <p className="text-sm">
              Nenhuma norma revisada nesta coleção ainda.
            </p>
          </EmptyState>
        </section>
      ) : (
        <div className="grid gap-3">
          {detail.items.map((norm) => (
            <NormCard key={norm.id} norm={norm} />
          ))}
        </div>
      )}
    </div>
  );
}
