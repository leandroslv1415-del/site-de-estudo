import { describe, expect, it } from "vitest";
import {
  hasSessionCookie,
  mapAuthErrorMessage,
  safeNextPath,
} from "@/lib/supabase/auth-config";

describe("safeNextPath", () => {
  it("aceita caminhos internos relativos e bloqueia open redirects", () => {
    expect(safeNextPath("/vade-mecum/lei-10406-2002")).toBe(
      "/vade-mecum/lei-10406-2002",
    );
    expect(safeNextPath("/anotacoes")).toBe("/anotacoes");
    expect(safeNextPath("//evil.com")).toBe("/vade-mecum");
    expect(safeNextPath("https://evil.com")).toBe("/vade-mecum");
    expect(safeNextPath("/\\evil.com")).toBe("/vade-mecum");
    expect(safeNextPath(null)).toBe("/vade-mecum");
  });
});

describe("hasSessionCookie", () => {
  it("detecta apenas cookies de sessão do Supabase", () => {
    expect(hasSessionCookie([{ name: "sb-proj-auth-token" }])).toBe(true);
    expect(hasSessionCookie([{ name: "sb-proj-auth-token.0" }])).toBe(true);
    expect(hasSessionCookie([{ name: "theme" }])).toBe(false);
  });
});

describe("mapAuthErrorMessage", () => {
  it("traduz erros comuns sem vazar detalhes internos", () => {
    expect(mapAuthErrorMessage("Invalid login credentials")).toBe(
      "E-mail ou senha incorretos.",
    );
    expect(mapAuthErrorMessage("Email not confirmed")).toContain("Confirme");
  });
});
