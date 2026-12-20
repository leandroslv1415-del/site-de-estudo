import { publicConfiguration } from "@/lib/supabase/env.mts";

export const AUTH_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export function publicAuthConfig() {
  return publicConfiguration(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function hasSessionCookie(cookies: ReadonlyArray<{ name: string }>): boolean {
  return cookies.some(
    (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"),
  );
}

/**
 * Garante redirecionamento apenas para caminhos internos seguros,
 * bloqueando open redirects (`//`, `https:`, `\`, etc.).
 */
export function safeNextPath(
  candidate: string | null | undefined,
  fallback = "/vade-mecum",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("\n") ||
    trimmed.includes("\r")
  ) {
    return fallback;
  }
  return trimmed;
}

export function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes("invalid login credentials") ||
    lower.includes("invalid_credentials")
  ) {
    return "E-mail ou senha incorretos.";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirme seu e-mail pelo link enviado antes de entrar.";
  }
  if (lower.includes("password should be at least")) {
    return "A senha deve ter pelo menos 8 caracteres.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.";
  }
  if (lower.includes("user already registered")) {
    return "Se o endereço ainda não estiver confirmado, verifique sua caixa de entrada ou tente entrar.";
  }
  return "Não foi possível concluir a solicitação. Tente novamente.";
}
