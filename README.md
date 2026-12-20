# Ambiente de estudos

Plataforma pessoal e experimental de estudos e gestão do conhecimento. A primeira área prevista é o Direito, com uma base técnica que poderá acolher outras áreas no futuro.

A Fase B disponibiliza o [laboratório visual](http://localhost:3000/design-system) para avaliação. A rota `/` abre a estrutura da Fase C com um índice temporário de áreas. As funcionalidades de produto descritas em `docs/vision.md` são propostas e ainda não estão implementadas.

## Objetivos desta base

- Disponibilizar um aplicativo Next.js com App Router, TypeScript, Tailwind CSS e ESLint.
- Preparar a configuração inicial do shadcn/ui e do Vitest.
- Documentar visão, arquitetura, roadmap e decisões para a evolução por fases.

## Stack

- Next.js 16, com App Router
- React 19
- TypeScript em modo strict
- Tailwind CSS 4
- ESLint 10
- shadcn/ui
- Lucide React
- Vitest
- pnpm
- Git

As versões resolvidas no lockfile são a referência de instalação. O registro das decisões está em `docs/decisions.md`.

## Pré-requisitos

- Node.js 22.18.0 ou superior
- pnpm 12.29.0, declarado em `packageManager`
- Git

O pnpm pode ser ativado com o Corepack incluído no Node.js:

```bash
corepack enable
corepack prepare pnpm@12.29.0 --activate
```

Se `pnpm` não estiver no `PATH`, os mesmos comandos podem ser executados com `corepack pnpm`.

## Instalação

Na raiz do repositório:

```bash
pnpm install
```

Use somente o pnpm. Não misture `package-lock.json` ou `yarn.lock` com este projeto.

## Execução local

```bash
pnpm dev
```

O aplicativo fica disponível em [http://localhost:3000](http://localhost:3000).

Para executar a build de produção e servi-la localmente:

```bash
pnpm build
pnpm start
```

## Validação

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:watch
pnpm build
```

## Estrutura

```text
/
├── AGENTS.md
├── README.md
├── docs/
├── src/
│   ├── app/
│   ├── components/
│   └── lib/
├── components.json
├── vitest.config.mts
└── arquivos de configuração do Next.js, TypeScript e ESLint
```

Os diretórios `src/modules/`, `src/hooks/`, e `src/types/` fazem parte da organização prevista e serão criados quando houver código correspondente. A navegação é compartilhada pelas rotas de produto.

## Documentação complementar

- [Visão](docs/vision.md)
- [Arquitetura](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Design system](docs/design-system.md)
- [Decisões](docs/decisions.md)
- [Histórico de desenvolvimento](docs/worklog.md)
- [Instruções para agentes](AGENTS.md)

## Estado atual

Fase C disponível para revisão visual. Em [Visão geral](http://localhost:3000/), use Ctrl+K ou ⌘K para buscar páginas, setas para selecionar, Enter para abrir e Escape para fechar. No laboratório, o atalho filtra seções. Apenas tema e estado da barra lateral são salvos localmente. Os módulos e o painel definitivo continuam pendentes.

## Acervo legislativo

Diagnóstico local independente da aplicação. Consulte o [relatório](docs/legal-acervo/diagnostic.md), a [reprodução e estratégia](docs/legal-acervo/extraction-strategy.md) e o [roadmap](docs/roadmap.md). Não versionar a fonte nem resultados locais.

A referência consolidada fica em `data/acervo-legislativo/`. Consulte a [consolidação D.6/D.7](docs/legal-acervo/consolidation.md) para o formato e as verificações.

## Supabase · E.1

Os clientes e a Supabase CLI estão preparados. Para criar o projeto remoto, configurar as variáveis e validar separadamente a Data API e o PostgreSQL, siga o [guia de conexão](docs/supabase.md). As rotas existentes podem ser executadas sem credenciais.
