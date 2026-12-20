import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Scale } from "lucide-react";
import { fetchAllMainAreas } from "@/lib/vade-mecum/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Áreas do Direito · Vade Mecum",
  description: "Explore a legislação organizada por áreas do Direito.",
};

export default async function VadeMecumAllAreasPage() {
  const areas = await fetchAllMainAreas();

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
          <Scale className="size-4!" />
          Áreas do Direito
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Todas as áreas jurídicas ({areas.length})
        </h1>
        <p className="text-sm text-muted-foreground">
          Selecione uma área para consultar normas-base, legislação essencial,
          importante e complementar.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {areas.map((area) => (
          <Link
            key={area.id}
            href={`/vade-mecum/areas/${area.slug}`}
            className="group rounded-xl border bg-surface p-5 hover:border-primary hover:bg-hover/50 transition-colors flex items-center justify-between gap-3"
          >
            <span className="text-sm sm:text-base font-medium text-foreground group-hover:text-primary">
              {area.name}
            </span>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
