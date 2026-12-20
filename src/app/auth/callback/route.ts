import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/supabase/auth-config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = safeNextPath(searchParams.get("next"), "/vade-mecum");

  if (!code) {
    return NextResponse.redirect(
      new URL("/entrar?erro=confirmacao", request.url),
    );
  }

  const supabase = await createServerSupabaseClient(true);
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL("/entrar?erro=confirmacao", request.url),
    );
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
