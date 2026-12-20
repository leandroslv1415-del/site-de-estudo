"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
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
import { HighlightPopover } from "@/components/vade-mecum/highlight-popover";
import {
  createHighlightAction,
  deleteHighlightAction,
  updateHighlightColorAction,
} from "@/app/(workspace)/vade-mecum/[slug]/actions";
import {
  HIGHLIGHT_COLOR_META,
  extractPrefixSuffix,
  hasRangeOverlap,
  resolveDeviceHighlights,
  type HighlightColor,
  type ResolvedHighlight,
  type SavedDeviceHighlight,
} from "@/lib/study/highlights";
import { MAX_HIGHLIGHT_LENGTH } from "@/lib/study/validation";
import type { SavedDeviceNote } from "@/lib/study/personal-reader";

type Block = {
  id: string;
  deviceId?: string;
  deviceVersionId?: string | null;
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

type HighlightPopoverState =
  | {
      mode: "create";
      top: number;
      left: number;
      deviceId: string;
      deviceVersionId: string;
      selectedText: string;
      startOffset: number;
      endOffset: number;
      prefixText: string;
      suffixText: string;
    }
  | {
      mode: "edit";
      top: number;
      left: number;
      highlight: ResolvedHighlight;
    };

export function Reader({
  blocks,
  normSlug = "",
  isAuthenticated = false,
  initialNotesByDeviceId = {},
  initialHighlightsByDeviceId = {},
}: {
  blocks: Block[];
  normSlug?: string;
  isAuthenticated?: boolean;
  initialNotesByDeviceId?: Record<string, SavedDeviceNote>;
  initialHighlightsByDeviceId?: Record<string, SavedDeviceHighlight[]>;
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
  const [highlightsByDeviceId, setHighlightsByDeviceId] = useState<
    Record<string, SavedDeviceHighlight[]>
  >(initialHighlightsByDeviceId);
  const [selectedDevice, setSelectedDevice] =
    useState<SelectedDeviceTarget | null>(null);
  const [popover, setPopover] = useState<HighlightPopoverState | null>(null);
  const [highlightError, setHighlightError] = useState<string | null>(null);
  const [isHighlightPending, startHighlightTransition] = useTransition();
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

  const { searchRegex, blockMatchOffsets, count } = useMemo(() => {
    const term = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!term) {
      return {
        searchRegex: null as RegExp | null,
        blockMatchOffsets: [] as number[],
        count: 0,
      };
    }
    const regex = new RegExp(term, "giu");
    const offsets: number[] = [];
    let total = 0;
    for (const block of blocks) {
      offsets.push(total);
      const matches = block.text.match(regex);
      if (matches) {
        total += matches.length;
      }
    }
    return {
      searchRegex: regex,
      blockMatchOffsets: offsets,
      count: total,
    };
  }, [blocks, query]);

  const blocksByDeviceId = useMemo(() => {
    const map = new Map<string, Block>();
    for (const b of blocks) {
      if (b.deviceId) map.set(b.deviceId, b);
    }
    return map;
  }, [blocks]);

  useEffect(() => {
    if (!popover) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPopover(null);
        setHighlightError(null);
      }
    }
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-highlight-popover='true']")) return;
      if (target?.closest("[data-highlight-id]")) return;
      setPopover(null);
      setHighlightError(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [popover]);

  const handleSelectNote = useCallback((target: SelectedDeviceTarget) => {
    setSelectedDevice(target);
  }, []);

  const handleClickHighlight = useCallback(
    (highlight: ResolvedHighlight, rect: DOMRect) => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return;
      setHighlightError(null);
      setPopover({
        mode: "edit",
        top: Math.max(56, rect.top - 8),
        left: Math.min(window.innerWidth - 140, Math.max(140, rect.left + rect.width / 2)),
        highlight,
      });
    },
    [],
  );

  const handleArticleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    const startEl = findDeviceElement(range.startContainer);
    const endEl = findDeviceElement(range.endContainer);

    if (!startEl || !endEl || startEl !== endEl) {
      setPopover(null);
      setHighlightError(null);
      return;
    }

    const deviceId = startEl.dataset.deviceId;
    const deviceVersionId = startEl.dataset.deviceVersionId;
    if (!deviceId) return;

    const block = blocksByDeviceId.get(deviceId);
    if (!block) return;

    const preRange = document.createRange();
    preRange.selectNodeContents(startEl);
    preRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = preRange.toString().length;
    const selectedText = range.toString();
    const endOffset = startOffset + selectedText.length;

    if (
      !selectedText.trim() ||
      selectedText.length > MAX_HIGHLIGHT_LENGTH ||
      endOffset <= startOffset ||
      block.text.slice(startOffset, endOffset) !== selectedText
    ) {
      return;
    }

    const existing = resolveDeviceHighlights(
      block.text,
      highlightsByDeviceId[deviceId] ?? [],
      deviceVersionId || null,
    );
    const overlaps = existing.some((h) =>
      hasRangeOverlap(h.resolvedStart, h.resolvedEnd, startOffset, endOffset),
    );
    if (overlaps) {
      return;
    }

    if (!deviceVersionId && isAuthenticated) {
      return;
    }

    const rect = range.getBoundingClientRect();
    const { prefixText, suffixText } = extractPrefixSuffix(
      block.text,
      startOffset,
      endOffset,
    );

    setHighlightError(null);
    setPopover({
      mode: "create",
      top: Math.max(56, rect.top - 8),
      left: Math.min(window.innerWidth - 140, Math.max(140, rect.left + rect.width / 2)),
      deviceId,
      deviceVersionId: deviceVersionId ?? "",
      selectedText,
      startOffset,
      endOffset,
      prefixText,
      suffixText,
    });
  }, [blocksByDeviceId, highlightsByDeviceId, isAuthenticated]);

  function handleSelectHighlightColor(color: HighlightColor) {
    if (!popover) return;
    setHighlightError(null);

    if (popover.mode === "create") {
      const payload = {
        deviceId: popover.deviceId,
        deviceVersionId: popover.deviceVersionId,
        selectedText: popover.selectedText,
        startOffset: popover.startOffset,
        endOffset: popover.endOffset,
        prefixText: popover.prefixText,
        suffixText: popover.suffixText,
        color,
      };
      startHighlightTransition(async () => {
        const res = await createHighlightAction(payload);
        if (!res.ok) {
          setHighlightError(res.error);
          return;
        }
        setHighlightsByDeviceId((prev) => {
          const list = prev[res.highlight.deviceId] ?? [];
          return {
            ...prev,
            [res.highlight.deviceId]: [...list, res.highlight],
          };
        });
        window.getSelection()?.removeAllRanges();
        setPopover(null);
      });
      return;
    }

    const targetHighlight = popover.highlight;
    if (targetHighlight.color === color) {
      setPopover(null);
      return;
    }

    startHighlightTransition(async () => {
      const res = await updateHighlightColorAction(targetHighlight.id, color);
      if (!res.ok) {
        setHighlightError(res.error);
        return;
      }
      setHighlightsByDeviceId((prev) => {
        const list = prev[targetHighlight.deviceId] ?? [];
        return {
          ...prev,
          [targetHighlight.deviceId]: list.map((item) =>
            item.id === targetHighlight.id ? { ...item, color: res.color } : item,
          ),
        };
      });
      setPopover(null);
    });
  }

  function handleDeleteHighlight() {
    if (!popover || popover.mode !== "edit") return;
    const targetHighlight = popover.highlight;
    setHighlightError(null);

    startHighlightTransition(async () => {
      const res = await deleteHighlightAction(targetHighlight.id);
      if (!res.ok) {
        setHighlightError(res.error);
        return;
      }
      setHighlightsByDeviceId((prev) => {
        const list = prev[targetHighlight.deviceId] ?? [];
        const nextList = list.filter((item) => item.id !== targetHighlight.id);
        if (nextList.length === 0) {
          const next = { ...prev };
          delete next[targetHighlight.deviceId];
          return next;
        }
        return {
          ...prev,
          [targetHighlight.deviceId]: nextList,
        };
      });
      setPopover(null);
    });
  }

  useEffect(() => {
    const match = article.current?.querySelector<HTMLElement>(
      '[data-match="' + index + '"]',
    );
    if (!match) return;
    match.setAttribute("aria-current", "true");
    match.scrollIntoView({ block: "center" });
    return () => match.removeAttribute("aria-current");
  }, [index, blocks, query]);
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
          onMouseUp={handleArticleMouseUp}
          className="panel min-w-0 flex-1 px-4 py-7 sm:p-9"
        >
          <div
            style={{ fontSize: size }}
            className={
              "mx-auto max-w-[70ch] leading-[1.75] wrap-anywhere " +
              (serif ? "font-reading" : "font-sans")
            }
          >
            {blocks.map((block, i) => (
              <DeviceRow
                key={block.id}
                block={block}
                searchRegex={searchRegex}
                baseMatchIndex={blockMatchOffsets[i] ?? 0}
                hasNote={Boolean(block.deviceId && notesByDeviceId[block.deviceId])}
                isSelected={Boolean(
                  block.deviceId && selectedDevice?.deviceId === block.deviceId,
                )}
                highlights={
                  block.deviceId ? highlightsByDeviceId[block.deviceId] : undefined
                }
                onSelectNote={handleSelectNote}
                onClickHighlight={handleClickHighlight}
              />
            ))}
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
      {popover ? (
        <HighlightPopover
          mode={popover.mode}
          top={popover.top}
          left={popover.left}
          isAuthenticated={isAuthenticated}
          loginHref={`/entrar?next=${encodeURIComponent(`/vade-mecum/${normSlug}`)}`}
          activeColor={popover.mode === "edit" ? popover.highlight.color : undefined}
          isPending={isHighlightPending}
          errorMessage={highlightError}
          onSelectColor={handleSelectHighlightColor}
          onDelete={popover.mode === "edit" ? handleDeleteHighlight : undefined}
          onClose={() => {
            setPopover(null);
            setHighlightError(null);
          }}
        />
      ) : null}
    </div>
  );
}

function findDeviceElement(node: Node | null): HTMLElement | null {
  if (!node) return null;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  return el?.closest<HTMLElement>("[data-device-id]") ?? null;
}

const DeviceRow = memo(function DeviceRow({
  block,
  searchRegex,
  baseMatchIndex,
  hasNote,
  isSelected,
  highlights,
  onSelectNote,
  onClickHighlight,
}: {
  block: Block;
  searchRegex: RegExp | null;
  baseMatchIndex: number;
  hasNote: boolean;
  isSelected: boolean;
  highlights: SavedDeviceHighlight[] | undefined;
  onSelectNote: (target: SelectedDeviceTarget) => void;
  onClickHighlight: (highlight: ResolvedHighlight, rect: DOMRect) => void;
}) {
  const { id, deviceId, deviceVersionId, label, type, text } = block;
  const level = levels[type];
  const Tag = level ? "h3" : "p";
  const canAnnotate = Boolean(deviceId && ANNOTATABLE_TYPES.has(type));

  const resolvedHighlights = useMemo(
    () =>
      canAnnotate && highlights?.length
        ? resolveDeviceHighlights(text, highlights, deviceVersionId ?? null)
        : [],
    [canAnnotate, highlights, text, deviceVersionId],
  );

  const renderedText = useMemo(
    () =>
      renderDeviceText({
        text,
        type,
        searchRegex,
        baseMatchIndex,
        resolvedHighlights,
        onClickHighlight,
      }),
    [
      text,
      type,
      searchRegex,
      baseMatchIndex,
      resolvedHighlights,
      onClickHighlight,
    ],
  );

  const inner = (
    <Tag
      id={id}
      data-device-id={canAnnotate ? deviceId : undefined}
      data-device-version-id={canAnnotate ? (deviceVersionId ?? "") : undefined}
      aria-level={level ? level + 1 : undefined}
      className={
        "scroll-mt-48 first:mt-0 " +
        (styles[type] ?? "mt-3") +
        (canAnnotate ? " pr-9" : "") +
        (isSelected ? " rounded-md bg-selected/50" : "")
      }
    >
      {renderedText}
    </Tag>
  );

  if (!canAnnotate || !deviceId) {
    return <div>{inner}</div>;
  }

  return (
    <div className="group relative">
      {inner}
      <button
        type="button"
        onClick={() =>
          onSelectNote({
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

function renderDeviceText({
  text,
  type,
  searchRegex,
  baseMatchIndex,
  resolvedHighlights,
  onClickHighlight,
}: {
  text: string;
  type: string;
  searchRegex: RegExp | null;
  baseMatchIndex: number;
  resolvedHighlights: ResolvedHighlight[];
  onClickHighlight: (highlight: ResolvedHighlight, rect: DOMRect) => void;
}) {
  if (!searchRegex && resolvedHighlights.length === 0) {
    return type === "artigo" ? <ArticleText text={text} /> : text;
  }

  const artPrefixLen =
    type === "artigo"
      ? (text.match(/^Art\.\s*\d[\d.]*(?:º|°)?(?:-[A-Z])?/i)?.[0]?.length ?? 0)
      : 0;

  const searchMatches: Array<{ start: number; end: number }> = [];
  if (searchRegex) {
    const localRegex = new RegExp(searchRegex.source, searchRegex.flags);
    let match: RegExpExecArray | null;
    while ((match = localRegex.exec(text)) !== null) {
      if (match[0].length === 0) break;
      searchMatches.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  const pointSet = new Set<number>([0, text.length]);
  if (artPrefixLen > 0 && artPrefixLen < text.length) {
    pointSet.add(artPrefixLen);
  }
  for (const h of resolvedHighlights) {
    pointSet.add(h.resolvedStart);
    pointSet.add(h.resolvedEnd);
  }
  for (const m of searchMatches) {
    pointSet.add(m.start);
    pointSet.add(m.end);
  }

  const points = Array.from(pointSet).sort((a, b) => a - b);
  const nodes: React.ReactNode[] = [];
  const seenMatches = new Set<number>();

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start >= end) continue;

    const slice = text.slice(start, end);
    const isBold = start < artPrefixLen;
    const highlight =
      resolvedHighlights.find(
        (h) => start >= h.resolvedStart && end <= h.resolvedEnd,
      ) ?? null;
    const matchIdx = searchMatches.findIndex(
      (m) => start >= m.start && end <= m.end,
    );

    let content: React.ReactNode = isBold ? <strong>{slice}</strong> : slice;

    if (matchIdx !== -1) {
      const isFirstMatchSlice = !seenMatches.has(matchIdx);
      if (isFirstMatchSlice) seenMatches.add(matchIdx);
      content = (
        <mark
          data-match={isFirstMatchSlice ? baseMatchIndex + matchIdx : undefined}
          className="bg-selected text-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground"
        >
          {content}
        </mark>
      );
    }

    if (highlight) {
      const meta = HIGHLIGHT_COLOR_META[highlight.color];
      content = (
        <mark
          data-highlight-id={highlight.id}
          title={`Grifo (${meta.label}) — clique para alterar ou remover`}
          onClick={(event) => {
            onClickHighlight(
              highlight,
              event.currentTarget.getBoundingClientRect(),
            );
          }}
          className={`cursor-pointer rounded-[2px] px-0.5 transition-colors ${meta.bgClass}`}
        >
          {content}
        </mark>
      );
    }

    nodes.push(<span key={`${start}-${end}`}>{content}</span>);
  }

  return nodes;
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
