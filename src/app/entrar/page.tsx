import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Scale } from "lucide-react";
import { AuthForm } from "@/app/entrar/auth-form";
import { safeNextPath } from "@/lib/supabase/auth-config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const instant = false;

export const metadata: Metadata = {
  title: "Entrar · CódigoBase",
  description:
    "Entre ou crie sua conta para salvar normas, grifos e anotações durante seus estudos.",
};

interface SearchParams {
  next?: string;
  erro?: string;
  modo?: string;
}

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const resolved = await searchParams;
  const nextPath = safeNextPath(resolved.next, "/vade-mecum");
  const initialMode =
    resolved.modo === "cadastro"
      ? "signup"
      : resolved.modo === "recuperar"
        ? "recover"
        : resolved.modo === "nova-senha"
          ? "update-password"
          : "signin";

  const user = await getAuthenticatedUser();
  if (user && initialMode !== "update-password") {
    redirect(nextPath);
  }

  const initialError =
    resolved.erro === "confirmacao"
      ? "Não foi possível confirmar o link de acesso. Solicite um novo link ou tente entrar."
      : resolved.erro === "saida"
        ? "Não foi possível encerrar a sessão. Tente novamente."
        : null;

  return (
    <main className="min-h-dvh bg-background flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div>
          <Link
            href="/vade-mecum"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5!" />
            Voltar ao Vade Mecum
          </Link>
        </div>

        <section className="panel p-6 sm:p-8 space-y-6">
          <header className="space-y-2">
            <div className="row text-primary text-xs font-semibold uppercase tracking-widest">
              <Scale className="size-4!" />
              CódigoBase
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Entre no CódigoBase
            </h1>
            <p className="text-sm text-muted-foreground">
              Salve normas, grifos e anotações durante seus estudos.
            </p>
          </header>

          <AuthForm
            nextPath={nextPath}
            initialMode={initialMode}
            initialError={initialError}
          />
        </section>
      </div>
    </main>
  );
}
