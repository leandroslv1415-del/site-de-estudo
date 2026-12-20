import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Scale } from "lucide-react";
import { EmptyState } from "@/components/ui/controls";
import { NormCard } from "@/components/vade-mecum/norm-card";
import { fetchAreaDetail, type AreaNormEntry } from "@/lib/vade-mecum/queries";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ areaSlug: string }>;
}): Promise<Metadata> {
  const { areaSlug } = await params;
  const detail = await fetchAreaDetail(areaSlug);
  if (!detail) return { title: "Área não encontrada · Vade Mecum" };
  return {
    title: `${detail.area.name} · Vade Mecum`,
    description:
      detail.area.description ??
      `Legislação organizada para ${detail.area.name}.`,
  };
}

function NormGroupSection({
  title,
  entries,
}: {
  title: string;
  entries: AreaNormEntry[];
}) {
  if (!entries.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">
        {title}{" "}
        <span className="ml-1 text-sm font-normal text-muted-foreground">
          ({entries.length})
        </span>
      </h2>
      <div className="grid gap-3">
        {entries.map(({ norm }) => (
          <NormCard key={norm.id} norm={norm} />
        ))}
      </div>
    </section>
  );
}

export default async function VadeMecumAreaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ areaSlug: string }>;
  searchParams: Promise<{ sub?: string }>;
}) {
  const { areaSlug } = await params;
  const { sub } = await searchParams;
  const detail = await fetchAreaDetail(areaSlug, sub);

  if (!detail || (sub && !detail.activeSubarea)) {
    notFound();
  }

  const {
    area,
    subareas,
    activeSubarea,
    baseNorms,
    essentialNorms,
    importantNorms,
    complementaryNorms,
  } = detail;

  const totalShown =
    baseNorms.length +
    essentialNorms.length +
    importantNorms.length +
    complementaryNorms.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/vade-mecum/areas"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5!" />
          Todas as áreas
        </Link>

        <Link
          href={`/vade-mecum/todas?area=${encodeURIComponent(area.slug)}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Ver em todo o acervo
          <ArrowRight className="size-3.5!" />
        </Link>
      </div>

      <header className="panel p-6 sm:p-8 space-y-3">
        <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
          <Scale className="size-4!" />
          Área do Direito
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          {area.name}
          {activeSubarea ? ` · ${activeSubarea.name}` : ""}
        </h1>
        {area.description ? (
          <p className="text-sm text-muted-foreground">{area.description}</p>
        ) : null}

        {subareas.length > 0 ? (
          <nav
            aria-label="Subáreas"
            className="pt-2 flex flex-wrap gap-2 border-t"
          >
            <Link
              href={`/vade-mecum/areas/${area.slug}`}
              aria-current={!activeSubarea ? "page" : undefined}
              className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-hover aria-[current]:bg-selected aria-[current]:text-primary aria-[current]:border-primary"
            >
              Toda a área
            </Link>
            {subareas.map((subItem) => (
              <Link
                key={subItem.id}
                href={`/vade-mecum/areas/${area.slug}?sub=${encodeURIComponent(subItem.slug)}`}
                aria-current={
                  activeSubarea?.id === subItem.id ? "page" : undefined
                }
                className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-hover aria-[current]:bg-selected aria-[current]:text-primary aria-[current]:border-primary"
              >
                {subItem.name}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      {totalShown === 0 ? (
        <section className="panel p-8">
          <EmptyState>
            <p className="text-base font-medium text-foreground">
              Curadoria em andamento para esta área
            </p>
            <p className="text-sm text-center max-w-md">
              Ainda não há normas aprovadas nesta área. Você pode consultar
              todas as normas do acervo pela busca geral.
            </p>
            <Link
              href="/vade-mecum/todas"
              className="mt-2 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Explorar todo o acervo
            </Link>
          </EmptyState>
        </section>
      ) : (
        <div className="space-y-8">
          <NormGroupSection title="Normas-base" entries={baseNorms} />
          <NormGroupSection
            title="Legislação essencial"
            entries={essentialNorms}
          />
          <NormGroupSection
            title="Legislação importante"
            entries={importantNorms}
          />
          <NormGroupSection
            title="Legislação complementar"
            entries={complementaryNorms}
          />
        </div>
      )}
    </div>
  );
}
