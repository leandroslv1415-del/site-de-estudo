import Link from "next/link";
import { EmptyState } from "@/components/ui/controls";

export default function VadeMecumNormNotFound() {
  return (
    <section className="panel p-8">
      <EmptyState>
        <h1 className="text-lg font-semibold text-foreground">
          Norma não encontrada
        </h1>
        <p className="text-sm text-center max-w-md">
          Não localizamos uma norma com esse identificador no catálogo atual.
        </p>
        <Link
          href="/vade-mecum"
          className="mt-2 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Voltar ao catálogo
        </Link>
      </EmptyState>
    </section>
  );
}
