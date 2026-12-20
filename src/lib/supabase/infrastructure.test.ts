import { describe, expect, it, vi } from "vitest";
import { checkDataApi } from "@/lib/supabase/diagnostics.mts";
import { adminConfiguration, publicConfiguration } from "@/lib/supabase/env.mts";

const url = "https://example.supabase.co";
const publishable = "sb_publishable_fixture";
const secret = "sb_secret_fixture";

describe("configuração Supabase", () => {
  it("indica a variável ausente sem exigir configuração ao importar o módulo", () => {
    expect(() => publicConfiguration(undefined, publishable)).toThrow("NEXT_PUBLIC_SUPABASE_URL está ausente");
    expect(() => publicConfiguration(url, undefined)).toThrow("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY está ausente");
  });

  it("separa as credenciais e oculta valores em erros", () => {
    expect(publicConfiguration(url, publishable)).toEqual({ url, key: publishable });
    expect(adminConfiguration(url, secret)).toEqual({ url, key: secret });
    expect(() => publicConfiguration(url, secret)).toThrow(/chave do tipo sb_publishable_\.$/);
    expect(() => adminConfiguration(url, publishable)).toThrow(/chave do tipo sb_secret_\.$/);
    expect(() => adminConfiguration(url, "")).toThrow("SUPABASE_SECRET_KEY está ausente");
  });

  it.each(["http://example.supabase.co", "https://user:pass@example.test", url + "/rest/v1",
    url + "?key=test", url + "#fragment", "inválida"])("recusa URL inválida %s", (input) => {
    expect(() => publicConfiguration(input, publishable)).toThrow(/URL base HTTPS/);
  });

  it("permite HTTP no loopback para o ambiente local", () => {
    expect(publicConfiguration("http://127.0.0.1:54321/", publishable).url).toBe("http://127.0.0.1:54321");
  });

  it("bloqueia o módulo administrativo em um runtime comum", async () => {
    await expect(import("@/lib/supabase/admin")).rejects.toThrow(/Client Component/);
  });
});

describe("diagnóstico da Data API com respostas simuladas", () => {
  it("reconhece o erro esperado do PostgREST e envia a chave só ao destino configurado, sem seguir redirects", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ code: "PGRST205" }), {
      status: 404,
    }));
    await expect(checkDataApi({ url, key: secret }, request)).resolves.toEqual({ kind: "ok" });
    expect(request).toHaveBeenCalledWith(new URL(url + "/rest/v1/__e1_connectivity_probe__?limit=0"), expect.objectContaining({
      redirect: "manual",
      headers: { apikey: secret, accept: "application/json" },
    }));
  });

  it.each([
    [401, "rejected"], [403, "rejected"], [503, "unavailable"],
    [429, "unavailable"], [302, "unexpected"], [200, "unexpected"], [404, "unexpected"],
  ])("classifica HTTP %d como %s", async (status, kind) => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }));
    await expect(checkDataApi({ url, key: publishable }, request)).resolves.toEqual({ kind, status });
  });

  it("remove detalhes da exceção de transporte", async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error(secret));
    await expect(checkDataApi({ url, key: secret }, request)).resolves.toEqual({ kind: "network" });
  });
});
