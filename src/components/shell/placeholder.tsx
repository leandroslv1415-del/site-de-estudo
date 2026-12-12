import { currentPage, type Path } from "@/components/shell/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export function placeholder(path: Path) {
  const page = currentPage(path);
  if (!page) throw new Error("Missing destination");
  const { label, icon: Icon } = page;
  function Placeholder() {
    return (
      <section className="px-6 py-24 text-center">
        <Icon className="size-10! mx-auto text-primary" />
        <h1 className="text-3xl font-semibold tracking-tight mt-5">{label}</h1>
        <p className="text-muted-foreground mt-3 text-base">
          Esta área será implementada em uma próxima etapa.
        </p>
        <Link
          href="/"
          className="row w-fit mx-auto mt-6 text-primary hover:underline"
        >
          <ArrowLeft />
          Voltar à visão geral
        </Link>
      </section>
    );
  }
  return { Page: Placeholder, metadata: { title: label + " · Estudos" } };
}
