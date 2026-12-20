type CredentialName =
  | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  | "SUPABASE_SECRET_KEY";

type EnvironmentName = CredentialName | "NEXT_PUBLIC_SUPABASE_URL";

export class SupabaseConfigurationError extends Error {
  readonly kind: "missing" | "invalid";
  readonly variable: EnvironmentName;

  constructor(
    kind: "missing" | "invalid",
    variable: EnvironmentName,
    guidance: string,
  ) {
    super(`${variable} ${guidance}`);
    this.kind = kind;
    this.variable = variable;
    this.name = "SupabaseConfigurationError";
  }
}

function required(value: string | undefined, variable: EnvironmentName) {
  const normalized = value?.trim();
  if (!normalized) {
    throw new SupabaseConfigurationError("missing", variable, "está ausente.");
  }
  return normalized;
}

function projectUrl(value: string | undefined) {
  const variable = "NEXT_PUBLIC_SUPABASE_URL";
  const input = required(value, variable);
  const url = URL.parse(input);
  const loopback = url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    !url ||
    (url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
    url.username || url.password || url.pathname !== "/" || url.search || url.hash
  ) {
    throw new SupabaseConfigurationError(
      "invalid",
      variable,
      "deve ser a URL base HTTPS do projeto. HTTP é permitido no loopback local.",
    );
  }
  return url.origin;
}

function apiKey(value: string | undefined, variable: CredentialName, prefix: string) {
  const key = required(value, variable);
  if (!key.startsWith(prefix) || !/^[\w-]+$/.test(key.slice(prefix.length))) {
    throw new SupabaseConfigurationError(
      "invalid",
      variable,
      `deve conter uma chave do tipo ${prefix}.`,
    );
  }
  return key;
}

export function publicConfiguration(url: string | undefined, key: string | undefined) {
  return {
    url: projectUrl(url),
    key: apiKey(key, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_"),
  };
}

export function adminConfiguration(url: string | undefined, key: string | undefined) {
  return {
    url: projectUrl(url),
    key: apiKey(key, "SUPABASE_SECRET_KEY", "sb_secret_"),
  };
}
