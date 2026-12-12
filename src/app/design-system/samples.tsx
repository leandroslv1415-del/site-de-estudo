import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Plus,
  Star,
  Trash2,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import {
  Dialog,
  Sheet,
  Tooltip,
  DropdownMenu,
  Popover,
} from "@/components/ui/overlays";
import {
  Card,
  Badge,
  Alert,
  Avatar,
  Input,
  Textarea,
  SearchInput,
  Select,
  Checkbox,
  RadioGroup,
  Switch,
  Progress,
  Separator,
  Table,
  EmptyState,
  Skeleton,
} from "@/components/ui/controls";

function Palette() {
  return (
    <Card>
      <h2>Cores por função</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {[
          "background",
          "foreground",
          "surface",
          "primary",
          "primary-foreground",
          "secondary",
          "muted",
          "muted-foreground",
          "accent",
          "border",
          "input",
          "ring",
          "destructive",
          "success",
          "warning",
          "information",
          "selected",
          "hover",
          "disabled",
          "lavender",
          "soft",
          "highlight",
          "mint",
          "sky",
          "ink",
        ].map((key) => (
          <div key={key}>
            <div
              className="h-20 rounded-lg border"
              style={{ backgroundColor: "var(--" + key + ")" }}
            />
            <code className="block mt-2 break-all text-xs">{key}</code>
          </div>
        ))}
      </div>
    </Card>
  );
}
export function Samples({ page }: { page: number }) {
  const [title, setTitle] = useState("A");
  const invalid = title.trim().length < 3;
  const [message, setMessage] = useState("");
  const [star, setStar] = useState(false);
  if (page === 1) return <Palette />;
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {page === 2 && (
        <>
          <Card>
            <h2>Geist · Interface</h2>
            {[30, 24, 20, 16, 14, 12].map((n) => (
              <div key={n} className="border-t pt-3">
                <span className="caption">{n} px</span>
                <p
                  style={{ fontSize: n / 16 + "rem" }}
                  className={n >= 20 ? "font-semibold tracking-tight" : ""}
                >
                  Organização e revisão
                </p>
              </div>
            ))}
          </Card>
          <Card>
            <h2>Georgia · Leitura</h2>
            <p className="font-reading text-reading leading-relaxed">
              Ao relacionar uma ideia nova com aquilo que já conhecemos,
              construímos caminhos para recuperar essa informação mais tarde.
            </p>
            <Separator />
            <p className="tabular-nums">
              Art. 1º · § 3º · 0123456789 · I l 1 O 0
            </p>
          </Card>
        </>
      )}
      {page === 3 && (
        <>
          <Card>
            <h2>Unidade de 4 px</h2>
            {[4, 8, 12, 16, 24, 32, 40, 48].map((n) => (
              <div className="row" key={n}>
                <span className="w-12 tabular-nums">{n} px</span>
                <div
                  className="bg-primary h-3 rounded-sm"
                  style={{ width: n }}
                />
              </div>
            ))}
          </Card>
          <Card>
            <h2>Superfícies</h2>
            {[
              "rounded-md",
              "rounded-lg",
              "rounded-xl shadow-panel",
              "rounded-2xl shadow-lg",
            ].map((style, i) => (
              <div key={style} className={"border bg-surface p-4 " + style}>
                {
                  [
                    "6 px · Controle",
                    "8 px · Botão",
                    "10 px · Painel",
                    "14 px · Sobreposição",
                  ][i]
                }
              </div>
            ))}
          </Card>
        </>
      )}
      {page === 4 && (
        <>
          <Card>
            <h2>Hierarquia de ações</h2>
            <div className="row flex-wrap">
              <Button onClick={() => setMessage("Exemplo adicionado")}>
                <Plus />
                Adicionar
              </Button>
              <Button variant="outline" onClick={() => setMessage("")}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => setMessage("Exemplo removido")}
              >
                <Trash2 />
                Excluir
              </Button>
              <Tooltip
                trigger={
                  <IconButton
                    label="Favorito"
                    aria-pressed={star}
                    onClick={() => setStar(!star)}
                  >
                    <Star fill={star ? "currentColor" : "none"} />
                  </IconButton>
                }
              >
                Favorito
              </Tooltip>
            </div>
            <p role="status">{message}</p>
          </Card>
          <Card>
            <h2>Indisponibilidade</h2>
            <div className="row flex-wrap">
              <Button loading>Salvando</Button>
              <Button disabled>Continuar</Button>
            </div>
          </Card>
        </>
      )}
      {page === 5 && (
        <>
          <Card>
            <h2>Material de exemplo</h2>
            <SearchInput
              placeholder="Buscar material"
              aria-label="Buscar material"
            />
            <label className="block">
              Título
              <Input
                aria-invalid={invalid}
                aria-describedby="error"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            {invalid && (
              <p id="error" className="row text-destructive">
                <XCircle />
                Use pelo menos três caracteres.
              </p>
            )}
            <label>
              Descrição
              <Textarea placeholder="Escreva uma descrição" />
            </label>
          </Card>
          <Card>
            <h2>Preferências</h2>
            <label className="block">
              Formato
              <Select>
                <option>Documento</option>
                <option>Resumo</option>
              </Select>
            </label>
            <RadioGroup
              name="density"
              label="Densidade"
              options={["Confortável", "Compacta"]}
            />
            <label className="row">
              <Checkbox />
              Incluir referências
            </label>
            <label className="row">
              <Switch />
              Mostrar grifos
            </label>
          </Card>
        </>
      )}
      {page === 6 && (
        <>
          <Card>
            <h2>Janelas e painéis</h2>
            <div className="row flex-wrap">
              <Dialog
                title="Sobre a prévia"
                trigger={<Button>Abrir diálogo</Button>}
              >
                <p>Os materiais desta demonstração são fictícios.</p>
              </Dialog>
              <Sheet
                title="Detalhes do documento"
                trigger={<Button variant="outline">Abrir painel</Button>}
              >
                <p>Caderno de legislação · 40 páginas</p>
              </Sheet>
            </div>
          </Card>
          <Card>
            <h2>Ações contextuais</h2>
            <div className="row flex-wrap">
              <Popover
                title="Fonte"
                trigger={<Button variant="outline">Ver referência</Button>}
              >
                Caderno de legislação · p. 12
              </Popover>
              <DropdownMenu
                trigger={
                  <Button variant="secondary">
                    Ordenar
                    <ChevronDown />
                  </Button>
                }
                items={{
                  "Por nome": () => setMessage("Por nome"),
                  "Por data": () => setMessage("Por data"),
                }}
              />
            </div>
            <p role="status">{message}</p>
          </Card>
        </>
      )}
      {page === 7 && (
        <>
          <Card>
            <h2>Materiais fictícios</h2>
            <div className="row">
              <Avatar name="Ana Lima" />
              Ana Lima
            </div>
            <Table>
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Capítulo I</td>
                  <td>
                    <Badge>Em leitura</Badge>
                  </td>
                </tr>
                <tr>
                  <td>Introdução</td>
                  <td>Concluído</td>
                </tr>
              </tbody>
            </Table>
            <Progress value={60} label="Leitura" />
            <p>60% da leitura</p>
            <Alert>
              Material possivelmente desatualizado. Confira a fonte.
            </Alert>
          </Card>
          <Card>
            <h2>Carregamento</h2>
            <Skeleton />
            <Skeleton />
            <Separator />
            <EmptyState>Nenhum material encontrado</EmptyState>
          </Card>
        </>
      )}
      {page === 8 && (
        <>
          <Card>
            <h2>Art. 3º · Seleção</h2>
            <p className="text-reading font-reading leading-relaxed">
              As escolas promoverão{" "}
              <mark className="bg-lavender">atividades de leitura</mark> com a
              participação da comunidade.
            </p>
            <Separator />
            <p>
              <mark>Conceito</mark> e <mark className="bg-mint">exemplo</mark>
            </p>
          </Card>
          <Card>
            <h2>Histórico do texto</h2>
            <p>Redação anterior</p>
            <del className="text-destructive">O encontro será mensal.</del>
            <Separator />
            <p>Nova redação</p>
            <ins className="text-success">O encontro será semanal.</ins>
            <Alert>Exemplo fictício sem validade jurídica.</Alert>
          </Card>
        </>
      )}
      {page === 9 && (
        <>
          <Card>
            <div className="row text-primary">
              <BookOpen />
              Flashcard · 3 de 5
            </div>
            <h2>O que o princípio da igualdade abrange?</h2>
            <Separator />
            <p className="caption">Verso</p>
            <p>Acesso e permanência na instituição.</p>
            <Progress value={60} label="Sequência" />
          </Card>
          <Card>
            <h2>Qual é a frequência do encontro?</h2>
            <p className="row text-destructive">
              <XCircle />A · Mensal — incorreta
            </p>
            <p className="row text-success">
              <CheckCircle2 />B · Semanal — correta
            </p>
            <p>C · Anual</p>
          </Card>
        </>
      )}
    </div>
  );
}
