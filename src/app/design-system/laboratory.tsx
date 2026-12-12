"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Layers,
  PanelsTopLeft,
  Palette,
  Type,
  Box,
  MousePointer2,
  SlidersHorizontal,
  MessagesSquare,
  Table2,
  BookOpen,
  GalleryVerticalEnd,
  Sun,
  Moon,
  Monitor,
  PanelLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  FlaskConical,
  Menu,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/controls";
import { Reader } from "@/app/design-system/reader";
import { Samples } from "@/app/design-system/samples";

const pages = [
  [
    "Laboratório",
    "Ambiente de estudo",
    PanelsTopLeft,
    "Composição integrada dos componentes com conteúdo fictício.",
  ],
  [
    "Fundamentos",
    "Cores",
    Palette,
    "Paleta de identidade, superfícies e estados semânticos.",
  ],
  [
    "Fundamentos",
    "Tipografia",
    Type,
    "Hierarquia de interface e ritmo de leitura.",
  ],
  ["Fundamentos", "Espaçamento e forma", Box, "Escala, raios e elevação."],
  [
    "Componentes",
    "Botões e ações",
    MousePointer2,
    "Ações principais, alternativas e estados.",
  ],
  [
    "Componentes",
    "Formulários",
    SlidersHorizontal,
    "Entrada, seleção e validação de dados.",
  ],
  [
    "Componentes",
    "Sobreposições",
    MessagesSquare,
    "Controles contextuais e gerenciamento de foco.",
  ],
  [
    "Componentes",
    "Dados e feedback",
    Table2,
    "Estados, progresso e apresentação de materiais.",
  ],
  [
    "Estudos",
    "Leitura e grifos",
    BookOpen,
    "Seleção e comparação de redações fictícias.",
  ],
  [
    "Estudos",
    "Flashcards e questões",
    GalleryVerticalEnd,
    "Estados de revisão com exemplos fictícios.",
  ],
] as const;
function subscribe(callback: () => void) {
  window.addEventListener("themechange", callback);
  return () => window.removeEventListener("themechange", callback);
}
function Themes() {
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

export function Laboratory() {
  const [page, setPage] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const mobileSearch = useRef<HTMLInputElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [group, title, , description] = pages[page];
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false);
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]')
      ) {
        e.preventDefault();
        setExpanded(false);
        setHidden(false);
        const compact = window.matchMedia("(width < 64rem)").matches;
        if (compact && !drawer.current?.open) drawer.current?.showModal();
        requestAnimationFrame(() =>
          (compact ? mobileSearch : search).current?.focus(),
        );
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const matching = pages.filter(([, name]) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function navigation(mobile: boolean) {
    return (
      <div className="flex flex-col min-h-full bg-surface">
        <div className="row px-5 h-17 gap-3 shrink-0">
          <span className="grid place-items-center bg-primary text-primary-foreground size-9 rounded-xl">
            <Layers className="size-6!" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            Design System
          </span>
          {mobile && (
            <IconButton label="Fechar" onClick={() => drawer.current?.close()}>
              <X />
            </IconButton>
          )}
        </div>
        <div className="mx-4 my-4 relative [@media(max-height:52rem)]:my-2">
          <SearchInput
            ref={mobile ? mobileSearch : search}
            placeholder="Buscar..."
            aria-label="Buscar seções"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {!query && !mobile && (
            <kbd className="absolute right-2 top-2 text-xs text-muted-foreground border bg-muted rounded px-1 py-0.5">
              Ctrl K
            </kbd>
          )}
        </div>
        <nav aria-label="Seções do laboratório" className="flex-1 px-3 pb-4">
          {!matching.length && <p className="p-3">Nenhuma seção encontrada.</p>}
          {matching.map((item, i) => {
            const [category, name, Icon] = item;
            const index = pages.indexOf(item);
            return (
              <div key={name}>
                {category !== matching[i - 1]?.[0] && (
                  <h2 className="caption uppercase tracking-widest px-3 mt-6 mb-2 [@media(max-height:52rem)]:mt-3 text-[11px] font-semibold">
                    {category}
                  </h2>
                )}
                <button
                  className="item text-left mb-0.5 [@media(max-height:52rem)]:py-2"
                  aria-current={page === index ? "page" : undefined}
                  onClick={() => {
                    setPage(index);
                    setQuery("");
                    drawer.current?.close();
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="row border-t justify-center py-4 text-muted-foreground">
          <FlaskConical />
          Laboratório visual
        </div>
      </div>
    );
  }
  return (
    <div className="flex">
      <dialog
        ref={drawer}
        aria-label="Navegação do laboratório"
        className="h-dvh max-h-dvh w-72 bg-surface text-foreground backdrop:bg-black/30"
      >
        {navigation(true)}
      </dialog>
      {!hidden && !expanded && (
        <aside className="hidden lg:block sticky top-0 h-dvh overflow-auto w-62 shrink-0 border-r">
          {navigation(false)}
        </aside>
      )}
      <div className="min-w-0 flex-1">
        {!expanded && (
          <header className="row justify-between bg-surface border-b h-17 px-4 sm:px-8">
            <div className="row text-muted-foreground sm:gap-4">
              <IconButton
                className="lg:hidden"
                label="Abrir navegação"
                onClick={() => drawer.current?.showModal()}
              >
                <Menu />
              </IconButton>
              <IconButton
                className="hidden lg:inline-flex"
                label="Alternar navegação"
                onClick={() => setHidden(!hidden)}
              >
                <PanelLeft />
              </IconButton>
              <span className="h-5 border-l hidden sm:block" />
              {group}
              <ChevronRight className="hidden sm:block size-4!" />
              <span className="hidden sm:block text-foreground font-medium">
                {title}
              </span>
            </div>
            <Themes />
          </header>
        )}
        <main className="mx-auto max-w-320 px-4 sm:px-8 lg:px-10 xl:px-12 py-7 sm:py-10">
          <div className="row justify-between mb-7 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {title}
              </h1>
              <p className="mt-2 text-muted-foreground text-sm sm:text-base">
                {description}
              </p>
            </div>
            {!page && (
              <Button
                variant="outline"
                className="shrink-0 shadow-xs"
                aria-label={expanded ? "Reduzir" : "Expandir"}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <Minimize2 /> : <Maximize2 />}
                <span className="hidden sm:inline">
                  {expanded ? "Reduzir" : "Expandir"}
                </span>
              </Button>
            )}
          </div>
          {page === 0 ? <Reader /> : <Samples key={page} page={page} />}
        </main>
      </div>
    </div>
  );
}
