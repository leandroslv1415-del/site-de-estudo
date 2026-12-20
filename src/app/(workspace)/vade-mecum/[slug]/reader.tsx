"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronUp,
  ChevronDown,
  ListTree,
  MessageSquareText,
  Minus,
  NotebookPen,
  Plus,
  Search,
} from "lucide-react";
import { IconButton, Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays";
import {
  DeviceNotePanel,
  type SelectedDeviceTarget,
} from "@/components/vade-mecum/device-note-panel";
import type { SavedDeviceNote } from "@/lib/study/personal-reader";

type Block = {
  id: string;
  deviceId?: string;
  label?: string;
  type: string;
  text: string;
};

const ANNOTATABLE_TYPES = new Set([
  "artigo",
  "paragrafo",
  "paragrafo_unico",
  "inciso",
  "alinea",
  "item",
]);
const levels: Record<string, number> = {
  parte: 1,
  livro: 1,
  titulo: 2,
  anexo: 2,
  capitulo: 3,
  secao: 4,
  subsecao: 5,
};
const styles: Record<string, string> = {
  parte: "mt-10 border-b pb-3 text-[1.3em] font-bold",
  livro: "mt-10 border-b pb-3 text-[1.3em] font-bold",
  titulo: "mt-8 text-[1.15em] font-bold",
  anexo: "mt-8 font-bold",
  capitulo: "mt-7 font-semibold text-primary",
  secao: "mt-6 font-semibold",
  subsecao: "mt-5 italic font-semibold",
  artigo: "mt-6 first-letter:font-semibold",
  paragrafo: "mt-3 pl-3",
  paragrafo_unico: "mt-3 pl-3",
  inciso: "mt-2 pl-5 sm:pl-7",
  alinea: "mt-2 pl-7 sm:pl-10",
  item: "mt-2 pl-9 sm:pl-14",
};
const storageKey = "vade:typography";

export function Reader({
  blocks,
  normSlug = "",
  isAuthenticated = false,
  initialNotesByDeviceId = {},
}: {
  blocks: Block[];
  normSlug?: string;
  isAuthenticated?: boolean;
  initialNotesByDeviceId?: Record<string, SavedDeviceNote>;
}) {
  const [size, setSize] = useState(18);
  const [serif, setSerif] = useState(true);
  const [focus, setFocus] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [notesByDeviceId, setNotesByDeviceId] = useState<
    Record<string, SavedDeviceNote>
  >(initialNotesByDeviceId);
  const [selectedDevice, setSelectedDevice] =
    useState<SelectedDeviceTarget | null>(null);
  const article = useRef<HTMLElement>(null);
  const side = useRef<HTMLElement>(null);
  const outline = useMemo(() => {
    const headings = blocks.filter((b) => levels[b.type]);
    return headings.length
      ? headings
      : blocks.filter((b) => b.type === "artigo");
  }, [blocks]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const value = JSON.parse(localStorage.getItem(storageKey) ?? "null");
        if (
          Number.isInteger(value?.size) &&
          value.size >= 16 &&
          value.size <= 26
        )
          setSize(value.size);
        if (typeof value?.serif === "boolean") setSerif(value.serif);
      } catch {
        /* Preferências indisponíveis ou inválidas. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function changeFont(size: number, serif: boolean) {
    setSize(size);
    setSerif(serif);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ size, serif }));
    } catch {
      /* Mantém o ajuste na sessão atual. */
    }
  }

  useEffect(() => {
    const nodes = outline.map((b) => document.getElementById(b.id));
    function update() {
      let low = 0,
        high = nodes.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if ((nodes[mid]?.getBoundingClientRect().top ?? Infinity) <= 200)
          low = mid + 1;
        else high = mid;
      }
      setActive(nodes[Math.max(0, low - 1)]?.id ?? "");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [outline, size, serif, focus]);
  useEffect(() => {
    const panel = side.current;
    const current = panel?.querySelector<HTMLElement>("[aria-current]");
    if (panel && current)
      panel.scrollTop = current.offsetTop - panel.clientHeight / 2;
  }, [active, focus]);

  const { content, count } = useMemo(() => {
    let count = 0;
    const term = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = term ? new RegExp("(" + term + ")", "giu") : null;
    const content = blocks.map(({ id, deviceId, label, type, text }) => {
      const level = levels[type];
      const Tag = level ? "h3" : "p";
      const parts = pattern ? text.split(pattern) : [text];
      const canAnnotate = Boolean(deviceId && ANNOTATABLE_TYPES.has(type));
      const hasNote = Boolean(deviceId && notesByDeviceId[deviceId]);
      const isSelected = Boolean(
        deviceId && selectedDevice?.deviceId === deviceId,
      );

      const inner = (
        <Tag
          id={id}
          aria-level={level ? level + 1 : undefined}
          className={
            "scroll-mt-48 first:mt-0 " +
            (styles[type] ?? "mt-3") +
            (canAnnotate ? " pr-9" : "") +
            (isSelected ? " rounded-md bg-selected/50" : "")
          }
        >
          {parts.map((part, i) =>
            i % 2 ? (
              <mark
                key={i}
                data-match={count++}
                className="bg-selected text-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground"
              >
                {part}
              </mark>
            ) : type === "artigo" && i === 0 ? (
              <ArticleText key={i} text={part} />
            ) : (
              part
            ),
          )}
        </Tag>
      );

      if (!canAnnotate || !deviceId) {
        return <div key={id}>{inner}</div>;
      }

      return (
        <div key={id} className="group relative">
          {inner}
          <button
            type="button"
            onClick={() =>
              setSelectedDevice({
                deviceId,
                anchorId: id,
                label: label || "Dispositivo",
                text,
              })
            }
            aria-label={
              hasNote
                ? `Editar anotação em ${label || "dispositivo"}`
                : `Anotar ${label || "dispositivo"}`
            }
            aria-pressed={isSelected}
            title={hasNote ? "Ver ou editar anotação" : "Anotar dispositivo"}
            className={`absolute top-1 right-0 inline-flex size-7 items-center justify-center rounded-md border text-xs transition-opacity ${
              hasNote || isSelected
                ? "border-primary/40 bg-selected text-primary opacity-100"
                : "border-transparent bg-surface/90 text-muted-foreground opacity-70 hover:border-border hover:text-foreground lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            }`}
          >
            {hasNote ? (
              <MessageSquareText className="size-3.5!" />
            ) : (
              <NotebookPen className="size-3.5!" />
            )}
          </button>
        </div>
      );
    });
    return { content, count };
  }, [blocks, query, notesByDeviceId, selectedDevice?.deviceId]);
  useEffect(() => {
    const match = article.current?.querySelector<HTMLElement>(
      '[data-match="' + index + '"]',
    );
    if (!match) return;
    match.setAttribute("aria-current", "true");
    match.scrollIntoView({ block: "center" });
    return () => match.removeAttribute("aria-current");
  }, [index, content]);
  function move(delta: number) {
    if (count) setIndex((i) => (i + delta + count) % count);
  }
  const links = (
    <nav aria-label="Índice da norma">
      {outline.map(({ id, text, type }) => (
        <a
          key={id}
          href={"#" + id}
          onClick={() => setOpen(false)}
          aria-current={active === id ? "location" : undefined}
          title={text}
          style={{ paddingLeft: (levels[type] ?? 1) * 8 }}
          className="line-clamp-2 rounded-md py-2 pr-2 text-xs leading-relaxed text-muted-foreground hover:bg-hover aria-[current]:bg-selected aria-[current]:font-semibold aria-[current]:text-primary"
        >
          {text}
        </a>
      ))}
    </nav>
  );
  return (
    <div>
      <div className="sticky top-16 z-[5] mb-4 flex flex-wrap items-center gap-1 border-y bg-surface py-2">
        {outline.length > 0 && (
          <>
            <Button
              className="hidden! lg:inline-flex!"
              variant="ghost"
              aria-pressed={focus}
              onClick={() => setFocus(!focus)}
            >
              <ListTree />
              {focus ? "Mostrar índice" : "Modo foco"}
            </Button>
            <Dialog
              title="Índice da norma"
              sheet
              open={open}
              onOpenChange={setOpen}
              trigger={
                <button className="action lg:hidden!" aria-label="Abrir índice">
                  <ListTree />
                </button>
              }
            >
              {links}
            </Dialog>
          </>
        )}
        <label className="flex h-9 min-w-0 flex-1 basis-32 items-center gap-2 rounded-lg border px-2 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Buscar na norma"
            placeholder="Buscar na norma"
            className="min-w-0 flex-1 text-sm outline-none"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") move(e.shiftKey ? -1 : 1);
            }}
          />
          <span aria-live="polite" className="text-xs tabular-nums">
            {query.trim() && (count ? index + 1 + "/" + count : "0")}
          </span>
        </label>
        <IconButton
          label="Resultado anterior"
          disabled={!count}
          onClick={() => move(-1)}
        >
          <ChevronUp />
        </IconButton>
        <IconButton
          label="Próximo resultado"
          disabled={!count}
          onClick={() => move(1)}
        >
          <ChevronDown />
        </IconButton>
        <div className="ml-auto flex items-center">
          <IconButton
            label="Diminuir fonte"
            disabled={size <= 16}
            onClick={() => changeFont(size - 1, serif)}
          >
            <Minus />
          </IconButton>
          <output className="text-sm tabular-nums">{size} px</output>
          <IconButton
            label="Aumentar fonte"
            disabled={size >= 26}
            onClick={() => changeFont(size + 1, serif)}
          >
            <Plus />
          </IconButton>
          <Button
            variant="ghost"
            aria-label="Alternar tipografia"
            onClick={() => changeFont(size, !serif)}
            className={serif ? "font-reading" : "font-sans"}
          >
            {serif ? "Georgia" : "Geist"}
          </Button>
          <IconButton label="Ir ao topo" onClick={() => window.scrollTo(0, 0)}>
            <ArrowUp />
          </IconButton>
        </div>
      </div>
      <div className="flex items-start gap-5">
        {!focus && outline.length > 0 && (
          <aside
            ref={side}
            className="sticky top-36 hidden max-h-[calc(100dvh-10rem)] w-60 shrink-0 overflow-y-auto lg:block"
          >
            <h2 className="mb-2 px-2 text-sm font-semibold">Índice da norma</h2>
            {links}
          </aside>
        )}
        <article
          ref={article}
          className="panel min-w-0 flex-1 px-4 py-7 sm:p-9"
        >
          <div
            style={{ fontSize: size }}
            className={
              "mx-auto max-w-[70ch] leading-[1.75] wrap-anywhere " +
              (serif ? "font-reading" : "font-sans")
            }
          >
            {content}
          </div>
        </article>
        {selectedDevice ? (
          <aside
            aria-label="Painel de anotação"
            className="panel sticky top-36 hidden w-80 shrink-0 p-5 lg:block"
          >
            <DeviceNotePanel
              key={selectedDevice.deviceId}
              target={selectedDevice}
              normSlug={normSlug}
              isAuthenticated={isAuthenticated}
              savedNote={notesByDeviceId[selectedDevice.deviceId] ?? null}
              onSaved={(note) =>
                setNotesByDeviceId((prev) => ({
                  ...prev,
                  [note.deviceId]: note,
                }))
              }
              onDeleted={(deviceId) =>
                setNotesByDeviceId((prev) => {
                  const next = { ...prev };
                  delete next[deviceId];
                  return next;
                })
              }
              onClose={() => setSelectedDevice(null)}
            />
          </aside>
        ) : null}
      </div>
      {selectedDevice ? (
        <div className="lg:hidden">
          <Dialog
            title="Anotação"
            sheet
            open={Boolean(selectedDevice)}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) setSelectedDevice(null);
            }}
            trigger={<span className="hidden" aria-hidden />}
          >
            <DeviceNotePanel
              key={selectedDevice.deviceId}
              target={selectedDevice}
              normSlug={normSlug}
              isAuthenticated={isAuthenticated}
              savedNote={notesByDeviceId[selectedDevice.deviceId] ?? null}
              onSaved={(note) =>
                setNotesByDeviceId((prev) => ({
                  ...prev,
                  [note.deviceId]: note,
                }))
              }
              onDeleted={(deviceId) =>
                setNotesByDeviceId((prev) => {
                  const next = { ...prev };
                  delete next[deviceId];
                  return next;
                })
              }
              onClose={() => setSelectedDevice(null)}
            />
          </Dialog>
        </div>
      ) : null}
    </div>
  );
}

function ArticleText({ text }: { text: string }) {
  const prefix = text.match(/^Art\.\s*\d[\d.]*(?:º|°)?(?:-[A-Z])?/i)?.[0];
  return prefix ? (
    <>
      <strong>{prefix}</strong>
      {text.slice(prefix.length)}
    </>
  ) : (
    text
  );
}
