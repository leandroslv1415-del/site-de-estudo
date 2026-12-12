"use client";
import { useSyncExternalStore } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { IconButton } from "@/components/ui/button";
function subscribe(callback: () => void) {
  window.addEventListener("themechange", callback);
  return () => window.removeEventListener("themechange", callback);
}
export function ThemeSelector() {
  const theme = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme || "system",
    () => "system",
  );
  return (
    <div
      role="group"
      aria-label="Tema"
      className="row rounded-xl bg-secondary p-1 gap-0.5"
    >
      {(
        [
          ["light", "Claro", Sun],
          ["dark", "Escuro", Moon],
          ["system", "Automático", Monitor],
        ] as const
      ).map(([key, label, Icon]) => (
        <IconButton
          key={key}
          label={label}
          className="size-8 min-h-8 aria-pressed:bg-surface aria-pressed:shadow-sm aria-pressed:text-primary! aria-pressed:border-primary/40"
          aria-pressed={theme === key}
          onClick={() => {
            document.documentElement.dataset.theme = key;
            try {
              localStorage.setItem("theme", key);
            } catch {
              /* Storage may be unavailable in private browsing. */
            }
            window.dispatchEvent(new Event("themechange"));
          }}
        >
          <Icon />
        </IconButton>
      ))}
    </div>
  );
}
