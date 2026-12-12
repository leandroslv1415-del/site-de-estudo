import {
  LayoutGrid,
  Scale,
  LibraryBig,
  NotebookPen,
  ListChecks,
  Layers,
  History,
  BookX,
  GraduationCap,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  FlaskConical,
  type LucideIcon,
} from "lucide-react";
export type Destination = {
  href: string;
  label: string;
  icon: LucideIcon;
  group: string;
  keywords: string;
};
export const destinations = [
  {
    href: "/",
    label: "Visão geral",
    icon: LayoutGrid,
    group: "Geral",
    keywords: "início home painel",
  },
  {
    href: "/vade-mecum",
    label: "Vade Mecum",
    icon: Scale,
    group: "Conhecimento",
    keywords: "legislação leis códigos direito",
  },
  {
    href: "/biblioteca",
    label: "Biblioteca",
    icon: LibraryBig,
    group: "Conhecimento",
    keywords: "livros documentos materiais",
  },
  {
    href: "/anotacoes",
    label: "Anotações",
    icon: NotebookPen,
    group: "Conhecimento",
    keywords: "notas caderno",
  },
  {
    href: "/questoes",
    label: "Questões",
    icon: ListChecks,
    group: "Aprendizagem",
    keywords: "exercícios perguntas",
  },
  {
    href: "/flashcards",
    label: "Flashcards",
    icon: Layers,
    group: "Aprendizagem",
    keywords: "cartões fichas",
  },
  {
    href: "/revisoes",
    label: "Revisões",
    icon: History,
    group: "Aprendizagem",
    keywords: "revisar repetição",
  },
  {
    href: "/caderno-de-erros",
    label: "Caderno de erros",
    icon: BookX,
    group: "Aprendizagem",
    keywords: "erros",
  },
  {
    href: "/disciplinas",
    label: "Disciplinas",
    icon: GraduationCap,
    group: "Organização",
    keywords: "matérias assuntos",
  },
  {
    href: "/planejamento",
    label: "Planejamento",
    icon: CalendarDays,
    group: "Organização",
    keywords: "agenda calendário plano",
  },
  {
    href: "/desempenho",
    label: "Desempenho",
    icon: ChartNoAxesCombined,
    group: "Organização",
    keywords: "progresso estatísticas",
  },
  {
    href: "/configuracoes",
    label: "Configurações",
    icon: Settings,
    group: "Preferências",
    keywords: "ajustes opções tema",
  },
  {
    href: "/design-system",
    label: "Laboratório visual",
    icon: FlaskConical,
    group: "Laboratório",
    keywords: "design system componentes",
  },
] as const satisfies readonly Destination[];
export type Path = (typeof destinations)[number]["href"];
export const groups = Array.from(new Set(destinations.map((d) => d.group)));
export const sections = groups
  .filter((g) => g !== "Laboratório" && g !== "Preferências")
  .map((group) => ({
    group,
    items: destinations.filter((d) => d.group === group),
  }));
export function currentPage(path: string) {
  return destinations.find((d) => d.href === path);
}
function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[-\s]+/g, " ");
}
export function searchPages(value: string) {
  const term = normalize(value);
  return destinations
    .filter((d) =>
      normalize([d.label, d.group, d.keywords].join(" ")).includes(term),
    )
    .sort(
      (a, b) =>
        Number(normalize(b.label).startsWith(term)) -
        Number(normalize(a.label).startsWith(term)),
    );
}
