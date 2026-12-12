# Sistema visual em avaliação — Fase B

A direção índigo foi aprovada. A composição, a escala, a tipografia e os ajustes de contraste são propostas para revisão em [/design-system](http://localhost:3000/design-system). A paisagem em SVG identifica o documento fictício e separa seu título das ferramentas. Não há marca definitiva. Desde a Fase C, a rota inicial usa a navegação compartilhada.

## Pesquisa pública

- [JurisHand](https://jurishand.com/vade-mecum/legislacao-federal/constituicao-federal) foi a referência principal. A inspeção visual mostrou grupos na lateral, ícones pequenos, seleção em lavanda e caminho até a legislação. A página descreve marcações e anotações. O texto do leitor foi acessível, mas duas capturas do documento integral falharam. A barra de grifos local é uma proposta própria.
- [Linear](https://linear.app/docs/display-options) mostrou hierarquia compacta, divisórias discretas, menus e opções agrupadas na captura oficial de configuração de exibição.
- [NotebookLM](https://blog.google/technology/google-labs/notebooklm-new-features-december-2024/) separa fontes, conversa e produção de materiais na demonstração pública. A prévia aproxima texto, referência e notas, sem IA.
- [RemNote](https://help.remnote.com/) inspirou a proximidade entre organização das notas e revisão, com frente e verso distintos.
- [Notion](https://www.notion.so/help/writing-and-editing-basics) apresenta edição por blocos com ferramentas contextuais. O leitor mantém ações fora dos parágrafos.
- [Obsidian](https://help.obsidian.md/) relaciona notas e permite personalização. Os apontamentos remetem a artigos e o leitor admite ajustes.
- [Mobbin](https://mobbin.com/) serviu apenas como referência de classificação entre elementos e fluxos. Não houve acesso a coleções privadas ou áreas autenticadas.

## Tipografia e escala

[Inter](https://rsms.me/inter/) e [Geist](https://vercel.com/font) oferecem variações de peso e caracteres latinos. Mantivemos Geist via next/font pela leitura em controles pequenos, pelos algarismos tabulares e pela ausência de outra transferência. A [licença é OFL 1.1](https://github.com/vercel/geist-font). Compare acentos, I/l/1 e O/0 na seção Tipografia. Georgia local diferencia prosa e comandos sem redistribuir arquivos. Times New Roman ou serif do sistema assumem quando indisponível. A aparência varia por dispositivo.

- Metadados de 12 px, controles de 14 px, apoio de 16 px, títulos de 20, 24 e 30 px. Leitura inicial de 19 px com entrelinha 1,75 e ajuste de 16 a 26 em unidades relativas.
- Múltiplos de 4 px, raios de 6, 8, 10 e 14 px. Borda fina para estrutura, sombra discreta em painéis e maior em janelas. Transições de 150 ms respeitam movimento reduzido.
- Lucide em 18 px com traço 1,8 como padrão. Ações sem texto exigem nome acessível. O ícone de camadas identifica o catálogo.

## Tokens e temas

A fonte de verdade é `src/app/globals.css`. Use classes semânticas Tailwind ligadas por `@theme inline`. Não introduza cores literais em componentes.

| Token | Claro | Escuro |
| --- | --- | --- |
| background | #F8FAFC | #18181B |
| foreground | #1E293B | #E9EAF2 |
| surface | #FFFFFF | #212126 |
| primary | #4F46E5 | #A5B4FC |
| primary-foreground | #FFFFFF | #18183A |
| secondary | #F1F5F9 | #303039 |
| muted | #F8FAFC | #27272E |
| muted-foreground | #56657B | #B2B7C9 |
| accent | #EEF2FF | #333458 |
| border | #E2E8F0 | #393944 |
| input | #778399 | #87899D |
| ring | #4F46E5 | #C7D2FE |
| destructive | #B42331 | #FFABB4 |
| success | #087052 | #74E7BF |
| warning | #884900 | #FFD386 |
| information | #185FAC | #97CBFF |
| selected | #EEF2FF | #32335C |
| hover | #F1F5F9 | #35353F |
| disabled | #64748B | #A3A5B4 |
| lavender | #C7D2FE | #515395 |
| soft | #818CF8 | #818CF8 |
| highlight | #FEF0AA | #66511C |
| mint | #BCF4DC | #195747 |
| sky | #EEF2FF | #28294B |
| ink | #4945B9 | #707BC1 |

O cinza #64748B fica reservado ao estado desabilitado. O texto secundário foi escurecido para #56657B sobre fundos claros. Card e popover derivam de surface. Focus usa ring. As cores de grifo têm fundos próprios.

O padrão automático usa color-scheme e light-dark() em navegadores modernos. Um script inicial no head lê apenas light ou dark da chave theme antes do corpo. A exceção de hidratação está limitada ao elemento html cujo atributo data-theme muda nessa etapa. A seleção automática segue o sistema em tempo real. Se o armazenamento for negado, a escolha vale só na página aberta.

## Componentes e comportamento

O botão do registro shadcn foi adaptado com variantes e estados. Controles nativos e primitivas Base UI completam o conjunto em `src/components/ui`.

- Button, IconButton, Input, SearchInput, Textarea, Select, Checkbox, RadioGroup e Switch.
- Badge, Tooltip, DropdownMenu, Tabs, Separator, Card, Dialog, Sheet e Popover.
- Alert, Progress, Skeleton, Avatar, Table e EmptyState.

Use Ctrl+K ou ⌘K para filtrar seções. Em telas estreitas, abra o menu. Aa ajusta a leitura. Expandir oculta a navegação e Escape restaura a composição. O painel de notas passa para baixo do texto abaixo de 80 rem. O histórico usa del e ins com rótulos. As alternativas têm texto e ícones para indicar acerto e erro. Os exemplos de legislação, documentos e revisão são fictícios e descartáveis.

## Verificação e limites

Referência WCAG 2.2 AA. Testes de tokens verificam pares essenciais a 4,5:1 para texto e 3:1 para foco e bordas de campos. O laboratório usa foco visível, rótulos, teclado, estados ARIA e elementos nativos. As verificações pontuais não certificam conformidade. Faltam avaliação com tecnologia assistiva, zoom extremo e comparação entre mecanismos de navegador. Aprovação visual e avaliação de conforto em sessões longas permanecem abertas.

## Fase C — Navegação em avaliação

A proposta mantém Geist, tokens semânticos e Lucide. A barra mede 248 px ou 64 px na escala padrão. O cabeçalho ocupa 64 px. Abaixo de 64 rem, o menu abre em diálogo nativo com rolagem interna, Escape e fechamento ao navegar. A rota ativa combina peso, fundo e aria-current. No modo compacto, tooltips aparecem à direita. O link de salto leva ao conteúdo.

A busca por páginas abre pelo cabeçalho ou Ctrl+K / ⌘K. Aceita termos alternativos e ignora acentos e caixa. Setas movem a opção ativa, Enter navega e Escape fecha. Não pesquisa dados de estudo. O índice inicial, o nome Estudos e o ícone de livro são provisórios. A paisagem continua restrita ao laboratório.
