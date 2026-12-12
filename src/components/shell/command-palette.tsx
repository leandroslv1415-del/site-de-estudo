"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, CornerDownLeft } from "lucide-react";
import { Dialog } from "@/components/ui/overlays";
import { SearchInput } from "@/components/ui/controls";
import { searchPages } from "@/components/shell/navigation";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = searchPages(query);
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const path = usePathname();
  function change(next: boolean) {
    setOpen(next);
    setQuery("");
    setIndex(0);
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !e.isComposing
      ) {
        e.preventDefault();
        if (!document.querySelector("dialog[open]") && !e.repeat)
          trigger.current?.click();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  function go(href: string) {
    change(false);
    router.push(href);
  }
  return (
    <Dialog
      title="Ir para uma página"
      wide
      open={open}
      onOpenChange={change}
      trigger={
        <button
          ref={trigger}
          aria-label="Buscar páginas"
          aria-keyshortcuts="Control+k Meta+k"
          className="action text-muted-foreground max-sm:px-2 sm:border sm:rounded-lg sm:bg-background sm:gap-3"
        >
          <Search />
          <span className="hidden sm:inline">Buscar páginas</span>
          <kbd className="hidden md:block caption border rounded-md bg-surface px-1.5 py-0.5 ml-8">
            Ctrl K
          </kbd>
        </button>
      }
    >
      <SearchInput
        autoFocus
        role="combobox"
        aria-label="Nome da página"
        aria-autocomplete="list"
        aria-expanded
        aria-controls="destinations"
        aria-activedescendant={results.length ? "result-" + index : undefined}
        placeholder="Digite o nome da página…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIndex(0);
          document.getElementById("destinations")?.scrollTo(0, 0);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !results.length) return;
          if (e.key === "Enter") {
            e.preventDefault();
            go(results[index].href);
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next =
              (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
              results.length;
            setIndex(next);
            document
              .getElementById("result-" + next)
              ?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      <div
        role="listbox"
        aria-label="Páginas"
        id="destinations"
        className="max-h-[45dvh] overflow-auto mt-3"
      >
        {results.map(({ href, label, icon: Icon, group }, i) => (
          <div
            key={href}
            id={"result-" + i}
            role="option"
            aria-selected={index === i}
            className="row gap-3 cursor-pointer py-3 px-3 rounded-lg aria-selected:bg-selected aria-selected:text-primary aria-selected:font-medium"
            onMouseDown={(e) => e.preventDefault()}
            onMouseMove={() => setIndex(i)}
            onClick={() => go(href)}
          >
            <Icon />
            {label}
            <span className="caption ml-auto hidden sm:inline">
              {path === href ? "Página atual" : group}
            </span>
            {index === i && <CornerDownLeft className="size-4!" />}
          </div>
        ))}
      </div>
      {!results.length && (
        <p role="status" className="py-8 text-center text-muted-foreground">
          Nenhuma página encontrada.
        </p>
      )}
      <div className="caption flex flex-wrap gap-4 border-t pt-3 mt-3">
        <span>↑ ↓ Navegar</span>
        <span>Enter Abrir</span>
        <span>Esc Fechar</span>
      </div>
    </Dialog>
  );
}
