"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/controls";
import { mapAuthErrorMessage } from "@/lib/supabase/auth-config";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type AuthMode = "signin" | "signup" | "recover" | "update-password";

export function AuthForm({
  nextPath,
  initialMode = "signin",
  initialError = null,
}: {
  nextPath: string;
  initialMode?: AuthMode;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (mode !== "update-password") {
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError("Informe um e-mail válido.");
        return;
      }
    }

    if (mode === "signin" || mode === "signup" || mode === "update-password") {
      if (password.length < 8) {
        setError("A senha deve ter pelo menos 8 caracteres.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();

      if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInErr) {
          setError(mapAuthErrorMessage(signInErr.message));
          return;
        }
        router.push(nextPath);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (signUpErr) {
          setError(mapAuthErrorMessage(signUpErr.message));
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }
        setNotice(
          "Se este e-mail ainda não estiver confirmado, enviamos um link de confirmação para você concluir o cadastro.",
        );
        return;
      }

      if (mode === "recover") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/entrar?modo=nova-senha")}`;
        const { error: recErr } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          { redirectTo },
        );
        if (recErr) {
          setError(mapAuthErrorMessage(recErr.message));
          return;
        }
        setNotice(
          "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.",
        );
        return;
      }

      if (mode === "update-password") {
        const { error: updErr } = await supabase.auth.updateUser({ password });
        if (updErr) {
          setError(mapAuthErrorMessage(updErr.message));
          return;
        }
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setError("Não foi possível conectar ao serviço de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {mode !== "update-password" ? (
        <div
          role="tablist"
          aria-label="Modo de acesso"
          className="grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            onClick={() => switchMode("signin")}
            className={`rounded-md py-1.5 text-sm font-medium transition-colors ${
              mode === "signin"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => switchMode("signup")}
            className={`rounded-md py-1.5 text-sm font-medium transition-colors ${
              mode === "signup"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Criar conta
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode !== "update-password" ? (
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-foreground"
            >
              E-mail
            </label>
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              aria-invalid={Boolean(error)}
            />
          </div>
        ) : null}

        {mode !== "recover" ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-foreground"
              >
                {mode === "update-password" ? "Nova senha" : "Senha"}
              </label>
              {mode === "signin" ? (
                <button
                  type="button"
                  onClick={() => switchMode("recover")}
                  className="text-xs text-primary hover:underline"
                >
                  Esqueci minha senha
                </button>
              ) : null}
            </div>
            <Input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 8 caracteres"
              aria-invalid={Boolean(error)}
            />
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        {notice ? (
          <p
            role="status"
            className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
          >
            {notice}
          </p>
        ) : null}

        <Button type="submit" disabled={loading} className="w-full">
          {loading
            ? "Processando..."
            : mode === "signin"
              ? "Entrar"
              : mode === "signup"
                ? "Criar conta"
                : mode === "recover"
                  ? "Enviar link de recuperação"
                  : "Salvar nova senha"}
        </Button>

        {mode === "recover" ? (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground"
          >
            Voltar para entrar
          </button>
        ) : null}
      </form>
    </div>
  );
}
