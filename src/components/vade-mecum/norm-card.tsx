import Link from "next/link";
import { CheckCircle2, Clock3, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/controls";
import type { CatalogNormItem } from "@/lib/vade-mecum/queries";

export function formatNormTechnicalLine(norm: CatalogNormItem): string {
  const parts = [norm.species];
  if (norm.number) parts.push(`nº ${norm.number}`);
  if (norm.year) parts.push(`/${norm.year}`);
  return parts.join(" ").replace(" /", "/");
}

export function getNormDisplayTitle(norm: CatalogNormItem): string {
  return (
    norm.editorial?.friendly_name ||
    norm.official_identifiers?.senado?.norma_nome ||
    norm.title
  );
}

export function NormCard({ norm }: { norm: CatalogNormItem }) {
  const isLinked = norm.validation_status === "official_metadata_linked";
  const officialUrl = norm.official_identifiers?.senado?.url_documento ?? null;
  const displayTitle = getNormDisplayTitle(norm);
  const technicalLine = formatNormTechnicalLine(norm);
  const shortCode = norm.editorial?.short_code;
  const categoryName = norm.editorial?.category_name;

  return (
    <article className="panel p-5 transition-colors hover:bg-hover/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {shortCode ? (
              <span className="rounded bg-selected px-1.5 py-0.5 font-semibold text-primary">
                {shortCode}
              </span>
            ) : null}
            <span className="font-medium text-foreground">{technicalLine}</span>
            {categoryName ? (
              <>
                <span aria-hidden>·</span>
                <span>{categoryName}</span>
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
}
