# Arquitetura

## Stack adotada

| Tecnologia | Papel |
| --- | --- |
| Next.js 16, App Router | Aplicação web e roteamento |
| React 19 | Interface |
| TypeScript, `strict` | Tipagem estática |
| Tailwind CSS 4 | Estilos utilitários |
| ESLint 10 com `eslint-config-next` | Análise estática |
| shadcn/ui | Base para componentes de interface, preset base-nova com botão personalizado e primitivas Base UI |
| Lucide React | Biblioteca de ícones da interface |
| Vitest | Testes automatizados |
| pnpm | Gerenciador de pacotes |
| Git | Versionamento |

Cache Components e Partial Prefetching estão habilitados porque são o padrão estável do template atual do App Router. Não há uso de `use cache` nesta fase.

## Organização dos diretórios

```text
/
├── AGENTS.md          Instruções permanentes para agentes
├── README.md          Entrada do projeto
├── docs/              Visão, arquitetura, roadmap e decisões
├── src/
│   ├── app/           Rotas, layout e estilos globais
│   ├── components/    Componentes de interface da aplicação
│   └── lib/           Utilitários compartilhados
├── components.json    Configuração do shadcn/ui
└── vitest.config.mts  Configuração dos testes
```

Organização prevista, ainda sem diretórios vazios:


- `src/modules/` — módulos de produto, quando uma fase os introduzir
- `src/hooks/` — hooks reutilizáveis, quando houver interatividade que os justifique
- `src/types/` — tipos compartilhados, quando deixarem de pertencer a um único módulo
- `public/` — arquivos estáticos, quando existirem

O alias `@/` aponta para `src/`.

## Princípios

- Modularidade e baixo acoplamento, sem camadas criadas antes da necessidade.
- Separação entre interface, regras de negócio e integrações externas quando essas partes existirem.
- Tipagem consistente e testabilidade.
- Evolução incremental, fase a fase.
- O domínio jurídico não é o núcleo estrutural do repositório.

Nesta fase não há serviços, repositórios, bancos, APIs externas nem regras de negócio de estudo.

## Convenções

- Identificadores técnicos, arquivos e componentes em inglês.
- Textos de interface e documentação em português brasileiro.
- Componentes React declarados com `function`.
- Testes colocados ao lado do código, com o sufixo `.test.ts` ou `.test.tsx`.
- Um único gerenciador de pacotes: pnpm.

## Separação de responsabilidades

| Área | Responsabilidade atual |
| --- | --- |
| `src/app/` | Composição da rota e do documento HTML |
| `src/components/` | Navegação em `shell/` e controles em `ui/` |
| `src/lib/utils.ts` | Função `cn`, gerada pela configuração do shadcn/ui |
| `docs/` | Decisões e contexto que não cabem no código |

## Estratégia inicial de testes

O Vitest executa em ambiente `node`. O teste da página temporária renderiza o componente com `renderToStaticMarkup` e verifica o título, o aviso de desenvolvimento e a marcação semântica principal.

Os testes da Fase B verificam os estados acessíveis de botões e o contraste de pares de tokens nos dois temas. Não há meta numérica de cobertura. Não há suíte de integração, navegador ou API.

## Decisões efetivamente adotadas

O detalhamento está em `docs/decisions.md`. Em resumo: App Router, TypeScript strict, Tailwind, ESLint, pnpm, alias `@/`, configuração inicial do shadcn/ui e Vitest colocalizado.

## Limitações atuais

- `/` contém um índice temporário dentro do layout compartilhado. `/design-system` é uma página estática com um laboratório interativo local. `Laboratory` controla a navegação, `Reader` e `Samples` contêm amostras fictícias.
- Não há módulos funcionais, dados de estudo persistentes, autenticação ou integrações.
- `src/app/globals.css` centraliza tokens semânticos e sua exposição pelo Tailwind. O layout aplica a escolha local de tema antes da hidratação.
- A proposta de tipografia e os limites de compatibilidade estão em `design-system.md`.
- Não há pipeline de CI/CD, contêiner ou hospedagem configurados.
- Três plugins transitivos do `eslint-config-next` ainda declaram peer até o ESLint 9. O projeto usa o ESLint 10 suportado e não suprime esse aviso.

## Estrutura da Fase C

O grupo `src/app/(workspace)` preserva as URLs e compartilha layout de servidor entre a visão geral e onze páginas estáticas que usam `placeholder.tsx`. O laboratório é irmão do grupo. Cada rota pode substituir sua apresentação sem mudar o layout. A página temporária da fundação continua no repositório para preservar o teste histórico.

`src/components/shell/navigation.ts` reúne rótulos, grupos, ícones e termos de busca. A correspondência de rota é exata. `chrome.tsx` usa usePathname e links do Next para a barra, painel móvel e caminho. `command-palette.tsx` filtra destinos locais e usa o roteador. O seletor de tema é compartilhado com o laboratório. Os componentes interativos formam as fronteiras cliente.

- Geral — `/`
- Conhecimento — `/vade-mecum`, `/biblioteca`, `/anotacoes`
- Aprendizagem — `/questoes`, `/flashcards`, `/revisoes`, `/caderno-de-erros`
- Organização — `/disciplinas`, `/planejamento`, `/desempenho`
- Rodapé — `/configuracoes`
- Laboratório independente — `/design-system`

O script anterior à hidratação reconhece apenas light e dark para theme e collapsed para sidebar. Valores ausentes ou inválidos mantêm modo automático e barra expandida. Falha de gravação mantém os atributos do documento até a recarga. Não há persistência de conteúdo.
