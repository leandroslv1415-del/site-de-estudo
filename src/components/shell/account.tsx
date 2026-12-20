import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

async function logoutAction() {
  "use server";
  const supabase = await createServerSupabaseClient(true);
  const { error } = await supabase.auth.signOut({ scope: "local" });
  redirect(error ? "/entrar?erro=saida" : "/vade-mecum");
}

export async function Account() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return (
      <Link
        href="/entrar"
        className="inline-flex h-9 items-center rounded-lg border px-3 text-xs sm:text-sm font-medium text-primary hover:bg-hover"
      >
        Entrar
      </Link>
    );
  }

  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <form action={logoutAction} className="flex items-center gap-1.5 text-sm">
      <span
        title={user.email}
        aria-label={`Conta conectada: ${user.email}`}
        className="grid size-8 place-items-center rounded-full bg-selected text-xs font-semibold text-primary shrink-0"
      >
        {initials}
      </span>
      <button
        type="submit"
        className="action text-xs sm:text-sm text-muted-foreground hover:text-foreground"
      >
        Sair
      </button>
    </form>
  );
}
