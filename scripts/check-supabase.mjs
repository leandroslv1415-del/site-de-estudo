import { loadEnvFile } from "node:process";
import { adminConfiguration, publicConfiguration, SupabaseConfigurationError } from "../src/lib/supabase/env.mts";
import { checkDataApi } from "../src/lib/supabase/diagnostics.mts";

async function main() {
  try {
    loadEnvFile(".env.local");
  } catch (error) {
    if (error?.code !== "ENOENT") {
      console.error("Não foi possível carregar .env.local.");
      return 1;
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let failed = false;
  for (const [label, resolve] of [
    ["Publicável", () => publicConfiguration(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)],
    ["Administrativa", () => adminConfiguration(url, process.env.SUPABASE_SECRET_KEY)],
  ]) {
    try {
      const result = await checkDataApi(resolve());
      const messages = {
        ok: "Data API retornou PGRST205 para a relação de teste inexistente.",
        rejected: "credencial rejeitada ou acesso à API negado.",
        unavailable: "API temporariamente indisponível ou limite de requisições atingido.",
        unexpected: "resposta inesperada. Confira a URL e a disponibilidade do Data API.",
        network: "falha de rede, DNS, TLS ou tempo limite.",
      };
      const status = "status" in result ? ` (HTTP ${result.status})` : "";
      console.log(`${label} — ${messages[result.kind]}${status}`);
      failed ||= result.kind !== "ok";
    } catch (error) {
      console.error(`${label} — ${error instanceof SupabaseConfigurationError
        ? error.message
        : "falha inesperada no diagnóstico."}`);
      failed = true;
    }
  }

  console.log("Acesso SQL deve ser conferido separadamente com SELECT 1 no projeto correto.");
  return failed ? 1 : 0;
}

process.exitCode = await main();
