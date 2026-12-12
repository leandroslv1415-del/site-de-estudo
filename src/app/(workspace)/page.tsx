import Link from "next/link";
import { ArrowUpRight, ChevronRight, FlaskConical } from "lucide-react";
import { sections } from "@/components/shell/navigation";
export const metadata = { title: "Visão geral · Estudos" };
export default function Overview() {
  return (
    <div className="mx-auto max-w-5xl px-6 sm:px-12 pt-12 lg:pt-24 pb-12">
      <h1 className="text-3xl sm:text-4xl tracking-tight font-semibold">
        Visão geral
      </h1>
      <p className="mt-3 text-base text-muted-foreground">
        Explore as áreas de estudo. Os módulos ainda estão em desenvolvimento.
      </p>
      <div className="grid gap-8 my-10 border-y py-8 md:grid-cols-3">
        {sections
          .filter((s) => s.group !== "Geral")
          .map(({ group, items }) => (
            <section key={group}>
              <h2 className="text-base font-semibold mb-4">{group}</h2>
              {items.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="row group gap-3 rounded-lg py-2.5 px-2 -mx-2 hover:bg-selected focus-visible:bg-selected transition-colors"
                >
                  <Icon className="text-primary" />
                  {label}
                  <ChevronRight className="ml-auto size-4! text-muted-foreground invisible group-hover:visible group-focus-visible:visible" />
                </Link>
              ))}
            </section>
          ))}
      </div>
      <Link
        href="/design-system"
        className="row w-fit text-primary font-medium hover:underline"
      >
        <FlaskConical />
        Laboratório visual
        <ArrowUpRight className="size-4!" />
      </Link>
    </div>
  );
}
