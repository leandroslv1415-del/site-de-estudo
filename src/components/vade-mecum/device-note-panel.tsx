"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Trash2, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import {
  deleteDeviceNoteAction,
  upsertDeviceNoteAction,
} from "@/app/(workspace)/vade-mecum/[slug]/actions";
import type { SavedDeviceNote } from "@/lib/study/personal-reader";
import { MAX_NOTE_LENGTH } from "@/lib/study/validation";

export interface SelectedDeviceTarget {
  deviceId: string;
  anchorId: string;
  label: string;
  text: string;
}

export function DeviceNotePanel({
  target,
  normSlug,
  isAuthenticated,
  savedNote,
  onSaved,
  onDeleted,
  onClose,
}: {
  target: SelectedDeviceTarget;
  normSlug: string;
  isAuthenticated: boolean;
  savedNote: SavedDeviceNote | null;
  onSaved: (note: SavedDeviceNote) => void;
  onDeleted: (deviceId: string) => void;
  onClose: () => void;
}) {
  const [content, setContent] = useState(savedNote?.content ?? "");
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => textareaRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleSave() {
    setError(null);
    setStatusMsg(null);
    setConfirmDelete(false);

    if (!content.trim()) {
      setError("Escreva uma anotação antes de salvar.");
      return;
    }

    startTransition(async () => {
      const res = await upsertDeviceNoteAction(target.deviceId, content);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSaved(res.note);
      setStatusMsg("Anotação salva.");
    });
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await deleteDeviceNoteAction(target.deviceId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onDeleted(target.deviceId);
      setContent("");
      setConfirmDelete(false);
      setStatusMsg("Anotação excluída.");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary">
            Anotação do dispositivo
          </div>
          <div className="mt-0.5 text-sm font-semibold text-foreground truncate">
            {target.label || "Dispositivo"}
          </div>
        </div>
        <IconButton label="Fechar painel de anotação" onClick={onClose}>
          <X />
        </IconButton>
      </div>

      <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
        {target.text}
      </p>

      {!isAuthenticated ? (
        <div className="space-y-3 rounded-lg border p-4 text-sm">
          <p className="text-muted-foreground">
            Entre na sua conta para salvar anotações neste dispositivo.
          </p>
          <Link
            href={`/entrar?next=${encodeURIComponent(`/vade-mecum/${normSlug}#${target.anchorId}`)}`}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            Entrar para anotar
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="device-note-textarea"
                className="font-medium text-foreground"
              >
                Sua anotação
              </label>
              <span className="tabular-nums text-muted-foreground">
                {content.length.toLocaleString("pt-BR")}/
                {MAX_NOTE_LENGTH.toLocaleString("pt-BR")}
              </span>
            </div>
            <textarea
              id="device-note-textarea"
              ref={textareaRef}
              rows={6}
              maxLength={MAX_NOTE_LENGTH}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setStatusMsg(null);
              }}
              placeholder="Escreva seu comentário, remissão ou resumo..."
              className="field min-h-32 w-full resize-y text-sm leading-relaxed"
            />
          </div>

          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}

          {statusMsg ? (
            <p role="status" className="text-xs text-success">
              {statusMsg}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              onClick={handleSave}
              disabled={isPending}
              className="h-9 px-3 text-xs"
            >
              {isPending ? "Salvando..." : "Salvar anotação"}
            </Button>

            {savedNote ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  confirmDelete
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "text-muted-foreground hover:bg-hover hover:text-destructive"
                }`}
              >
                <Trash2 className="size-3.5!" />
                {confirmDelete ? "Confirmar exclusão" : "Excluir"}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
