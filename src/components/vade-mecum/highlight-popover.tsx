"use client";

import Link from "next/link";
import { Trash2, X } from "lucide-react";
import {
  HIGHLIGHT_COLORS,
  HIGHLIGHT_COLOR_META,
  type HighlightColor,
} from "@/lib/study/highlights";

interface HighlightPopoverProps {
  mode: "create" | "edit";
  top: number;
  left: number;
  isAuthenticated: boolean;
  loginHref: string;
  activeColor?: HighlightColor;
  isPending?: boolean;
  errorMessage?: string | null;
  onSelectColor: (color: HighlightColor) => void;
  onDelete?: () => void;
  onClose: () => void;
}

export function HighlightPopover({
  mode,
  top,
  left,
  isAuthenticated,
  loginHref,
  activeColor,
  isPending = false,
  errorMessage = null,
  onSelectColor,
  onDelete,
  onClose,
}: HighlightPopoverProps) {
  return (
    <div
      data-highlight-popover="true"
      role="dialog"
      aria-label={mode === "create" ? "Grifar trecho selecionado" : "Editar grifo"}
      style={{ top: `${top}px`, left: `${left}px` }}
      className="fixed z-50 -translate-x-1/2 -translate-y-full rounded-xl border border-border bg-popover px-2.5 py-2 text-popover-foreground shadow-lg"
      onMouseDown={(event) => {
        // Preserva a seleção nativa até o usuário clicar na cor desejada
        if (mode === "create") {
          event.preventDefault();
        }
      }}
    >
      {!isAuthenticated ? (
        <div className="flex items-center gap-2.5 text-xs">
          <span className="text-muted-foreground">
            Entre para salvar grifos.
          </span>
          <Link
            href={loginHref}
            className="rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Entrar
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            {HIGHLIGHT_COLORS.map((color) => {
              const meta = HIGHLIGHT_COLOR_META[color];
              const isActive = activeColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  disabled={isPending}
                  onClick={() => onSelectColor(color)}
                  aria-label={`Grifar em ${meta.label}`}
                  title={`Grifar em ${meta.label}`}
                  className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${meta.swatchClass} ${
                    isActive
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-popover"
                      : ""
                  }`}
                />
              );
            })}

            {mode === "edit" && onDelete ? (
              <>
                <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
                <button
                  type="button"
                  disabled={isPending}
                  onClick={onDelete}
                  aria-label="Remover grifo"
                  title="Remover grifo"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remover</span>
                </button>
              </>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="ml-0.5 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {errorMessage ? (
            <p className="max-w-[260px] text-[11px] leading-snug text-destructive">
              {errorMessage}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
