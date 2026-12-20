"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useSyncExternalStore } from "react";
import {
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ChevronRight,
  House,
} from "lucide-react";
import {
  currentPage,
  destinations,
  sections,
  type Destination,
} from "@/components/shell/navigation";
import { IconButton } from "@/components/ui/button";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { Tooltip } from "@/components/ui/overlays";
import { CommandPalette } from "@/components/shell/command-palette";

function subscribe(callback: () => void) {
  window.addEventListener("sidebarchange", callback);
  return () => window.removeEventListener("sidebarchange", callback);
}
function Navigation({
  compact = false,
  close,
}: {
  compact?: boolean;
  close?: () => void;
}) {
  const path = usePathname();
  function entry({ href, label, icon: Icon }: Destination) {
    const link = (
      <Link
        key={href}
        href={href}
        aria-current={path === href ? "page" : undefined}
        aria-label={label}
        onNavigate={close}
        className="shell-link"
      >
        <Icon />
        <span>{label}</span>
      </Link>
    );
    return compact ? (
      <Tooltip side="right" key={href} trigger={link}>
        {label}
      </Tooltip>
    ) : (
      link
    );
  }
  return (
    <nav
      className="flex flex-col flex-1 min-h-0"
      aria-label="Navegação principal"
    >
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {sections.map(({ group, items }) => (
          <section key={group} aria-label={group} className="shell-group">
            {group !== "Geral" && <h2>{group}</h2>}
            {items.map(entry)}
          </section>
        ))}
      </div>
      <div className="border-t p-3">
        {destinations.filter((d) => d.group === "Preferências").map(entry)}
      </div>
    </nav>
  );
}
function Brand({ close }: { close?: () => void }) {
  return (
    <Link
      href="/"
      aria-label="Estudos"
      onNavigate={close}
      className="row gap-2.5 font-semibold text-lg tracking-tight"
    >
      <span className="grid place-items-center rounded-xl size-8 bg-primary text-primary-foreground">
        <BookOpen className="size-5!" />
      </span>
      <span className="brand-text">Estudos</span>
    </Link>
  );
}
export function Sidebar() {
  const compact = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.sidebar === "collapsed",
    () => false,
  );
  return (
    <aside className="desktop-nav hidden lg:flex sticky top-0 h-dvh flex-col bg-background border-r shrink-0">
      <div className="h-16 row px-5">
        <Brand />
      </div>
      <Navigation compact={compact} />
    </aside>
  );
}
function Toggle() {
  const compact = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.sidebar === "collapsed",
    () => false,
  );
  return (
    <IconButton
      className="hidden lg:inline-flex"
      label={compact ? "Expandir navegação" : "Recolher navegação"}
      aria-expanded={!compact}
      onClick={() => {
        const value = compact ? "expanded" : "collapsed";
        document.documentElement.dataset.sidebar = value;
        try {
          localStorage.setItem("sidebar", value);
        } catch {
          /* Keep the DOM preference for this session. */
        }
        window.dispatchEvent(new Event("sidebarchange"));
      }}
    >
      {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
    </IconButton>
  );
}
function MobileNavigation() {
  const dialog = useRef<HTMLDialogElement>(null);
  function close() {
    dialog.current?.close();
  }
  return (
    <>
      <IconButton
        className="lg:hidden"
        label="Abrir navegação"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu />
      </IconButton>
      <dialog
        aria-label="Menu de navegação"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
        className="h-dvh max-h-dvh w-72 max-w-[90vw] text-foreground bg-background backdrop:bg-black/35"
      >
        <div className="flex h-full flex-col">
          <div className="row justify-between h-16 px-5">
            <Brand close={close} />
            <IconButton label="Fechar navegação" onClick={close}>
              <X />
            </IconButton>
          </div>
          <Navigation close={close} />
        </div>
      </dialog>
    </>
  );
}
function Breadcrumbs() {
  const page = currentPage(usePathname());
  return (
    <nav aria-label="Caminho" className="row min-w-0">
      {page?.href !== "/" && (
        <>
          <Link
            href="/"
            aria-label="Visão geral"
            className="text-muted-foreground hover:text-primary hidden sm:block"
          >
            <House />
          </Link>
          <ChevronRight className="size-4! text-muted-foreground hidden sm:block" />
        </>
      )}
      <span aria-current="page" className="font-medium truncate">
        {page?.label}
      </span>
    </nav>
  );
}
export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="row sticky top-0 z-10 bg-surface border-b px-3 sm:px-6 h-16">
      <Toggle />
      <MobileNavigation />
      <span className="border-l h-5 mx-2 hidden sm:block" />
      <Breadcrumbs />
      <div className="row ml-auto sm:gap-4">
        <CommandPalette />
        <ThemeSelector />
        {children}
      </div>
    </header>
  );
}
