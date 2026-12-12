# Histórico de desenvolvimento (Worklog)

Registro cronológico das atividades efetivamente realizadas no projeto.

## 2026-12-11 — Fase A: Inicialização e fundação do projeto (execução inicial)

- **Fase:** Fase A — Inicialização e fundação do projeto
- **Objetivo:** Estabelecer a base técnica inicial com Next.js (App Router), React, TypeScript em modo `strict`, Tailwind CSS, ESLint, configuração inicial do shadcn/ui, Vitest, documentação obrigatória e página inicial temporária.
- **Alterações realizadas:**
  - Inicialização do projeto com `pnpm` (`pnpm-lock.yaml` e `packageManager: "pnpm@12.29.0"`).
  - Configuração de Next.js `16.5.1` (Turbopack), React `19.3.1`, TypeScript (`strict: true`, alias `@/*` para `./src/*`), Tailwind CSS `4.3.5`, ESLint `10.17.0` (`eslint.config.mjs`), shadcn/ui (`components.json`, `src/lib/utils.ts`, preset `base-nova` em `src/app/globals.css`) e Vitest `5.1.2` (`vitest.config.ts`).
  - Implementação da página inicial temporária em `src/app/layout.tsx` (`lang="pt-BR"`), `src/app/page.tsx` e `src/components/temporary-home.tsx`.
  - Criação do teste inicial em `src/components/temporary-home.test.tsx`.
  - Criação da documentação base: `AGENTS.md`, `README.md`, `docs/vision.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/design-system.md` e `docs/decisions.md`.
- **Arquivos relevantes:**
  - `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `vitest.config.ts`, `components.json`, `.gitignore`
  - `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/components/temporary-home.tsx`, `src/components/temporary-home.test.tsx`, `src/lib/utils.ts`
  - `AGENTS.md`, `README.md`, `docs/vision.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/design-system.md`, `docs/decisions.md`
- **Validações executadas:** Execução interrompida antes da conclusão do `docs/worklog.md`, da validação completa registrada e do relatório final.
- **Resultados:** Estrutura, código e documentação inicial criados, aguardando fechamento documental e validações completas.
- **Limitações e pendências:** Faltavam a criação deste `docs/worklog.md`, o registro de `pnpm build` e `pnpm lint` completos e a entrega do relatório final da Fase A.

## 2026-12-12 — Fase A: Fechamento, validações e registro

- **Fase:** Fase A — Inicialização e fundação do projeto
- **Objetivo:** Concluir os itens pendentes da Fase A com a criação do `docs/worklog.md`, execução completa das validações técnicas e verificação do servidor de desenvolvimento.
- **Alterações realizadas:**
  - Criação de `docs/worklog.md`.
- **Arquivos relevantes:**
  - `docs/worklog.md`
- **Validações executadas:**
  - `pnpm typecheck` (`tsc --noEmit`)
  - `pnpm lint` (`eslint`)
  - `pnpm test` (`vitest run`)
  - `pnpm build` (`next build`)
  - `pnpm dev` (`next dev`) com verificação HTTP em `http://localhost:3000`
  - `git status --short`
- **Resultados:**
  - `pnpm typecheck`: aprovado (código de saída `0`, sem erros).
  - `pnpm lint`: aprovado (código de saída `0`, sem erros nem avisos).
  - `pnpm test`: aprovado (`1` arquivo de teste, `1` teste passando; aviso do Vite sobre sintaxe ESM em `vitest.config.ts` sem `"type": "module"` em `package.json`).
  - `pnpm build`: aprovado (código de saída `0`, rotas estáticas `/` e `/_not-found` geradas).
  - `pnpm dev`: inicializado na porta `3000` (`http://localhost:3000`), respondendo HTTP `200`.
- **Limitações e pendências:**
  - Nenhuma pendência impeditiva na Fase A. O repositório encontra-se com arquivos ainda não commitados, conforme regra de não realizar commits sem autorização expressa.
  - Três plugins transitivos do `eslint-config-next` mantêm peer até ESLint 9, conforme registrado na ADR-005 em `docs/decisions.md`.

## 2026-12-12 — Fase A.1: Auditoria e consolidação da fundação

- **Fase:** Fase A.1 — Auditoria e consolidação da fundação (etapa corretiva e preventiva da Fase A)
- **Objetivo:** Auditar compatibilidade de ESLint, resolver aviso ESM do Vitest, validar alias `@/`, levantar versões exatas resolvidas, verificar reprodutibilidade do ambiente e revalidar toda a fundação.
- **Alterações realizadas:**
  - Renomeação de `vitest.config.ts` para `vitest.config.mts` para eliminar o aviso de módulo ESM no Vite `8.4.2` sem alterar `"type"` global no `package.json`.
  - Atualização das referências a `vitest.config.mts` em `README.md` e `docs/architecture.md`.
  - Atualização das ADRs `ADR-005` e `ADR-007` em `docs/decisions.md` com o resultado da auditoria de peers do ESLint e a alteração da extensão do arquivo do Vitest.
- **Arquivos relevantes:**
  - `vitest.config.mts` (substitui `vitest.config.ts`)
  - `README.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/worklog.md`
- **Validações executadas:**
  - `pnpm install --frozen-lockfile`
  - `pnpm peers check`
  - `pnpm typecheck` (`tsc --noEmit`)
  - `pnpm lint` (`eslint`)
  - `pnpm test` (`vitest run`)
  - `pnpm build` (`next build`)
  - `pnpm dev` (`next dev`) com verificação HTTP em `http://localhost:3000`
  - `git status --short`
- **Resultados:**
  - `pnpm install --frozen-lockfile`: aprovado (exit `0`, lockfile atualizado e políticas de supply-chain aprovadas).
  - `pnpm peers check`: exit `1` esperado por `eslint-plugin-import@2.32.0`, `eslint-plugin-jsx-a11y@6.10.2` e `eslint-plugin-react@7.37.5` ainda declararem peer até ESLint 9 (sem versão estável mais recente compatível com ESLint 10).
  - `pnpm typecheck`: aprovado (exit `0`).
  - `pnpm lint`: aprovado (exit `0`, sem erros nem avisos).
  - `pnpm test`: aprovado (`1` arquivo, `1` teste passando, sem aviso de ESM).
  - `pnpm build`: aprovado (exit `0`, rotas `/` e `/_not-found` geradas).
  - `pnpm dev` + HTTP `http://localhost:3000`: ativo na porta `3000` respondendo HTTP `200`.
- **Limitações e pendências:**
  - Os três plugins transitivos de `eslint-config-next@16.5.1` seguem sem versão estável compatível com ESLint 10; decisão documentada na `ADR-005` sem uso de `overrides`, `--force` ou `--legacy-peer-deps`.
  - Nenhum commit foi realizado, respeitando a regra de não commitar sem autorização expressa.

## 2026-12-12 — Fase B em revisão

- Conferidos Git, documentos, ADRs, código, dependências e guias locais de rotas, CSS e componentes do Next. A busca inicial pelo caminho numerado falhou. Os guias estão em `dist/docs/app/getting-started`.
- Pesquisa pública descrita em `design-system.md`. Duas capturas do leitor integral do JurisHand falharam. A listagem pública foi inspecionada visualmente.
- Implementados tokens em globals.css, tema no layout, 24 controles e exemplos em /design-system. Apenas o botão foi obtido pelo CLI shadcn. Sem novas dependências do projeto. Prettier 3.6.2 executado via pnpm dlx informou versão mais recente.
- Refinamentos após inspeção no navegador incluíram corrigir divergência de hidratação por casas decimais no SVG, proporção e contraste da paisagem, indicação da seção ativa, busca no menu móvel e densidade em notebook. Removido import sem uso apontado pelo lint. Corrigida chave JSX ausente que interrompeu Prettier e typecheck (TS2657 e TS1005) durante o ajuste da validação do título.
- Validação final aprovada em pnpm typecheck, pnpm lint, pnpm test (5 testes em 3 arquivos) e pnpm build. HTTP 200 e conteúdo conferido em / e /design-system. Produção temporária na porta 3100 para capturas. Desenvolvimento na porta 3000.
- Inspeção em 1920×1080, 1440×900, 1366×768, 768×1024 e 390×844 sem transbordamento horizontal na prévia. Testados navegação, foco de diálogo, Escape, Ctrl+K, ajustes de leitura, temas, persistência após recarga e resposta à preferência emulada. Sem certificação WCAG ou teste com leitor de tela.
- Git continua com arquivos não rastreados. Sem commit. Mantida a ressalva da ADR-005. A direção proposta aguarda aprovação. Fase C não iniciada.

## 2026-12-12 — Fase C · App Shell e navegação

- Base limpa em afcb646. Implementados grupo de rotas, índice, onze apresentações temporárias, barra lateral, painel móvel, breadcrumbs, busca por páginas e preferências. Seletor de tema extraído do laboratório. Dependências e lockfile preservados.
- Durante a montagem, o servidor detectou imports ainda ausentes de shell.css, chrome e command-palette. O primeiro typecheck encontrou tipos gerados para a rota antiga (TS2307 e TS2344). Corrigido com pnpm exec next typegen. O formatador exigiu glob por causa dos parênteses no Windows. Git indicou conversão LF/CRLF e uma linha final excedente, corrigida. Indicador do Next movido para a direita e tooltips reposicionados após inspeção.
- pnpm typecheck, lint, test e build passaram. 12 testes em 4 arquivos, incluindo correspondência de rotas, termos alternativos, acentuação e busca vazia. HTTP 200 e título conferidos em 13 rotas.
- Navegador Windows em 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024 e 390×844. Verificados temas, preferência automática emulada, recarga, barra compacta, hover, foco, atalho Ctrl e Meta, busca sem resultados, seleção por seta e Enter, Escape, histórico, menu móvel e isolamento do laboratório. Sem novos erros de hidratação observados. Sem teste em Mac físico, leitor de tela ou armazenamento bloqueado.
- Mantida ADR-005. Sem commit ou publicação. Avaliação estética pendente. Fase D não iniciada.
