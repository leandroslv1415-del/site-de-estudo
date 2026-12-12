import { useState } from "react";
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Highlighter,
  MessageSquareText,
  MoreHorizontal,
  NotebookPen,
  PanelRight,
  TextCursorInput,
  FileText,
} from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { Tabs, Popover, DropdownMenu } from "@/components/ui/overlays";
import { Switch, Progress, EmptyState } from "@/components/ui/controls";
import { Landscape } from "@/app/design-system/landscape";

export function Reader() {
  const [notes, setNotes] = useState(true);
  const [saved, setSaved] = useState(false);
  const [serif, setSerif] = useState(true);
  const [size, setSize] = useState(19);
  const [marks, setMarks] = useState(true);
  return (
    <section className="panel overflow-clip">
      <div className="row flex-wrap justify-between border-b px-4 sm:px-6 py-3">
        <div className="row text-muted-foreground text-sm">
          <BookOpen className="text-primary" />
          Vade Mecum
          <ChevronRight className="size-4!" />
          <span className="text-foreground font-medium">Legislação</span>
        </div>
        <div className="row gap-1">
          <Popover
            title="Ajustes de leitura"
            trigger={
              <IconButton label="Ajustes de leitura">
                <span className="text-base">Aa</span>
              </IconButton>
            }
          >
            <label className="block">
              Tamanho · {size} px
              <input
                className="w-full accent-primary"
                type="range"
                min={16}
                max={26}
                value={size}
                onChange={(e) => setSize(+e.target.value)}
              />
            </label>
            <label className="row justify-between">
              Fonte serifada
              <Switch checked={serif} onChange={() => setSerif(!serif)} />
            </label>
          </Popover>
          <IconButton
            label="Exibir grifos"
            aria-pressed={marks}
            onClick={() => setMarks(!marks)}
          >
            <Highlighter />
          </IconButton>
          <IconButton
            label="Marcar página"
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} />
          </IconButton>
          <span className="border-l h-5 mx-2" />
          <IconButton
            label="Exibir anotações"
            aria-pressed={notes}
            onClick={() => setNotes(!notes)}
          >
            <PanelRight />
          </IconButton>
          <DropdownMenu
            trigger={
              <IconButton label="Mais opções">
                <MoreHorizontal />
              </IconButton>
            }
            items={{
              "Restaurar leitura": () => {
                setSize(19);
                setSerif(true);
                setMarks(true);
                setNotes(true);
                setSaved(false);
              },
              "Ocultar painel e grifos": () => {
                setNotes(false);
                setMarks(false);
              },
            }}
          />
        </div>
      </div>
      <div className="relative isolate overflow-hidden bg-sky px-6 py-8 sm:px-10 sm:py-10 max-sm:pb-20">
        <Landscape />
        <div className="relative">
          <div className="text-primary text-xs font-semibold tracking-widest uppercase mb-2">
            Lei fictícia nº 12.048
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Código de Educação
          </h2>
          <p className="mt-2 text-muted-foreground">
            Princípios e garantias do ensino
          </p>
        </div>
      </div>
      <div
        className={notes ? "grid xl:grid-cols-[minmax(0,1fr)_19rem]" : "grid"}
      >
        <article className="px-6 py-8 sm:px-10 sm:py-9 mx-auto w-full max-w-3xl">
          <p className="caption uppercase tracking-widest">Capítulo I</p>
          <h3 className="text-xl font-semibold tracking-tight mt-2 mb-5">
            Dos princípios gerais
          </h3>
          <div
            style={{ fontSize: size / 16 + "rem" }}
            className={`leading-[1.75] space-y-4 ${serif ? "font-reading" : ""}`}
          >
            <p>
              <strong className="text-primary">Art. 1º</strong> A educação é um
              direito de todos e tem por finalidade o{" "}
              <mark className={marks ? "" : "bg-transparent"}>
                pleno desenvolvimento da pessoa
              </mark>
              , seu preparo para o exercício da cidadania e sua formação para o
              trabalho.
            </p>
            <p>
              <strong className="text-primary">Art. 2º</strong> O ensino será
              orientado pelos seguintes princípios:
            </p>
            <p>
              <b>I</b> –{" "}
              <mark className={marks ? "bg-mint" : "bg-transparent"}>
                igualdade de condições
              </mark>{" "}
              para o acesso e a permanência nas instituições de ensino.
            </p>
            <p>
              <b>II</b> – liberdade de aprender, ensinar e compartilhar o
              conhecimento.
            </p>
          </div>
          <div className="row mt-7 caption">
            <FileText />
            Fonte fictícia · Caderno de legislação, p. 12
          </div>
        </article>
        {notes && (
          <aside className="border-t xl:border-t-0 xl:border-l px-6 py-5 bg-muted/50">
            <Tabs
              label="Painel de leitura"
              items={{
                Anotações: (
                  <div className="space-y-6">
                    <div className="row text-muted-foreground">
                      <NotebookPen />2 anotações
                    </div>
                    {[
                      "Pleno desenvolvimento da pessoa",
                      "Igualdade de condições",
                    ].map((q, i) => (
                      <section key={q} className="space-y-3">
                        <div className="row text-xs font-medium text-muted-foreground">
                          <MessageSquareText />
                          Art. {i + 1}º {i === 1 && "· Inciso I"}
                        </div>
                        <blockquote
                          className={`border-l-3 px-3 py-2 font-medium rounded-r-lg ${i ? "border-success bg-mint/55" : "border-warning bg-highlight/55"}`}
                        >
                          {q}
                        </blockquote>
                        <p className="leading-relaxed">
                          {i
                            ? "Lembrar que a garantia também se aplica à permanência."
                            : "Relacionar com a formação integral, além da preparação profissional."}
                        </p>
                      </section>
                    ))}
                  </div>
                ),
                Marcadores: saved ? (
                  <p className="row">
                    <Bookmark />
                    Código de Educação · p. 12
                  </p>
                ) : (
                  <EmptyState>Sem páginas marcadas</EmptyState>
                ),
              }}
            />
          </aside>
        )}
      </div>
      <footer className="row px-6 py-4 border-t caption gap-4">
        <TextCursorInput />
        Página 12 de 40
        <div className="flex-1">
          <Progress value={30} label="Leitura" />
        </div>
        30%
      </footer>
    </section>
  );
}
