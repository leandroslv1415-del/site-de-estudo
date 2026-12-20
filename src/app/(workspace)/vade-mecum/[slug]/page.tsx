import type { Metadata } from "next";
import { Reader } from "@/app/(workspace)/vade-mecum/[slug]/reader";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitBranch,
} from "lucide-react";
import { Alert, Badge, EmptyState } from "@/components/ui/controls";
import { FavoriteNormButton } from "@/components/vade-mecum/favorite-norm-button";
import {
  formatNormTechnicalLine,
  getNormDisplayTitle,
} from "@/components/vade-mecum/norm-card";
import { fetchPersonalReaderState } from "@/lib/study/personal-reader";
import { fetchNormDetail } from "@/lib/vade-mecum/queries";

export const instant = false;

function formatIsoDatePtBr(iso: string | null): string | null {
  if (!iso) return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await fetchNormDetail(slug);
  if (!detail) {
    return { title: "Norma não encontrada · Vade Mecum" };
  }
  const displayTitle = getNormDisplayTitle(detail.norm);
  return {
    title: `${displayTitle} · Vade Mecum`,
    description: detail.norm.ementa ?? `Leitura de ${displayTitle}`,
  };
}

export default async function VadeMecumNormReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ occ?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const detail = await fetchNormDetail(slug, resolvedSearch.occ);

  if (!detail) {
    notFound();
  }

  const { norm, occurrences, activeOccurrence, devices, relations } = detail;
  const personalState = await fetchPersonalReaderState(
    norm.id,
    activeOccurrence?.id ?? null,
  );
  const isLinked = norm.validation_status === "official_metadata_linked";
  const officialUrl = norm.official_identifiers?.senado?.url_documento ?? null;
  const urnLexml = norm.official_identifiers?.urn_lexml ?? null;
  const displayTitle = getNormDisplayTitle(norm);
  const publicationDate = formatIsoDatePtBr(norm.publication_date);
  const visibleRelations = relations.slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-5 sm:px-7">
      <div>
        <Link
          href="/vade-mecum"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5!" />
          Voltar ao catálogo do Vade Mecum
        </Link>
      </div>

      <header className="panel overflow-hidden">
        <div className="bg-sky px-6 py-7 sm:px-8 sm:py-8 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
              <BookOpen className="size-4!" />
              {norm.species}
              {norm.number ? ` nº ${norm.number}` : ""}
              {norm.year ? ` / ${norm.year}` : ""}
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
                <span className="inline-flex rounded-md border bg-surface px-2 py-1 text-xs font-medium text-muted-foreground">
                  Metadados não verificados
                </span>
              )}

              {officialUrl ? (
                <a
                  href={officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border bg-surface px-2.5 py-1 text-xs font-medium hover:bg-hover"
                >
                  Fonte oficial (Normas.leg.br)
                  <ExternalLink className="size-3.5!" />
                </a>
              ) : null}

              <FavoriteNormButton
                normId={norm.id}
                normSlug={norm.canonical_slug}
                initialIsFavorite={personalState.isFavorite}
                isAuthenticated={personalState.authenticated}
              />
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            {displayTitle}
          </h1>

          {norm.ementa ? (
            <p className="mt-3 max-w-3xl text-sm sm:text-base text-muted-foreground leading-relaxed">
              {norm.ementa}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {publicationDate ? (
              <span className="row gap-1.5">
                <Calendar className="size-3.5!" />
                Publicação no DOU: {publicationDate}
              </span>
            ) : null}
            {urnLexml ? (
              <span className="font-mono text-[11px] break-all">
                {urnLexml}
              </span>
            ) : null}
          </div>
        </div>

        <div className="p-4 sm:px-8 space-y-3 bg-surface">
          <Alert>
            <span className="text-xs sm:text-sm leading-relaxed">
              <strong>Textos em estado provisório (source_unverified):</strong>{" "}
              os dispositivos abaixo preservam a extração estruturada do acervo
              e ainda não foram confrontados linha a linha com o texto oficial
              vigente.
            </span>
          </Alert>

          {occurrences.length > 1 ? (
            <div className="rounded-lg border p-3 bg-muted/40 space-y-2">
              <div className="row text-xs font-medium text-foreground">
                <GitBranch className="size-3.5! text-primary" />
                Esta norma possui {occurrences.length} ocorrências distintas no
                acervo (não fundidas automaticamente):
              </div>
              <div className="flex flex-wrap gap-2">
                {occurrences.map((occ, index) => {
                  const isActive = occ.id === activeOccurrence?.id;
                  return (
                    <Link
                      key={occ.id}
                      href={`/vade-mecum/${norm.canonical_slug}?occ=${encodeURIComponent(occ.occurrence_id)}`}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-surface text-foreground hover:bg-hover"
                      }`}
                    >
                      Ocorrência {index + 1} · pp. {occ.start_page}–
                      {occ.end_page} ({occ.devices_count} nós)
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </header>

      {devices.length === 0 ? (
        <section className="panel p-8">
          <EmptyState>
            <p className="text-base font-medium text-foreground">
              Nenhum dispositivo estruturado disponível nesta ocorrência
            </p>
            <p className="text-sm text-center max-w-md">
              Esta norma foi catalogada sem nós estruturados para leitura nesta
              ocorrência.
            </p>
          </EmptyState>
        </section>
      ) : (
        <Reader
          key={activeOccurrence?.id}
          normSlug={norm.canonical_slug}
          isAuthenticated={personalState.authenticated}
          initialNotesByDeviceId={personalState.notesByDeviceId}
          initialHighlightsByDeviceId={personalState.highlightsByDeviceId}
          blocks={devices.map(
            ({
              id,
              device_version_id,
              device_order,
              device_type,
              text_content,
              label,
            }) => ({
              id: "dev-" + device_order,
              deviceId: id,
              deviceVersionId: device_version_id,
              label,
              type: device_type,
              text: text_content || label,
            }),
          )}
        />
      )}

      {visibleRelations.length > 0 ? (
        <section
          aria-labelledby="related-legislation-heading"
          className="panel p-6 sm:p-8 space-y-4"
        >
          <div className="space-y-1">
            <h2
              id="related-legislation-heading"
              className="text-lg font-semibold tracking-tight"
            >
              Legislação relacionada
            </h2>
            <p className="text-xs text-muted-foreground">
              Normas conectadas por vínculo jurídico ou referência de estudo.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {visibleRelations.map((rel) => {
              const relTitle = getNormDisplayTitle(rel.norm);
              const relTech = formatNormTechnicalLine(rel.norm);
              const shortCode = rel.norm.editorial?.short_code;
              const isLegal = rel.nature === "legal";

              return (
                <Link
                  key={rel.id}
                  href={`/vade-mecum/${rel.norm.canonical_slug}`}
                  className="group rounded-xl border bg-surface p-4 hover:border-primary hover:bg-hover/50 transition-colors space-y-1.5"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={
                        isLegal
                          ? "rounded bg-accent px-1.5 py-0.5 font-medium text-primary"
                          : "rounded border px-1.5 py-0.5 font-medium text-muted-foreground"
                      }
                    >
                      {rel.label}
                    </span>
                    {shortCode ? (
                      <span className="font-semibold text-primary">
                        {shortCode}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm font-semibold text-foreground group-hover:text-primary">
                    {relTitle}
                  </div>
                  <div className="text-xs text-muted-foreground">{relTech}</div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
