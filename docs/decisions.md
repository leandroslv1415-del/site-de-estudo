# Decisões técnicas

Decisões adotadas estão separadas das propostas ainda não aprovadas. A data refere-se ao dia em que a decisão foi registrada na Fase A.

## Adotadas

### ADR-001 — Stack de aplicação

- Data: 2026-12-11
- Contexto: o diretório continha apenas o repositório Git, sem aplicativo.
- Decisão: adotar Next.js 16.5.1 com App Router, React 19.3.1, TypeScript em modo strict, Tailwind CSS 4 e ESLint.
- Justificativa: é a stack solicitada para a fundação, em versões estáveis e compatíveis entre si.
- Alternativas consideradas: Pages Router; Biome no lugar do ESLint.
- Consequências: a evolução segue o modelo de rotas e layouts do App Router. Cache Components e Partial Prefetching permanecem ligados, pois são o padrão estável do template Next.js 16.5 e ainda não são exercidos por diretivas `use cache`.
- Status: adotada

### ADR-002 — TypeScript 5.9

- Data: 2026-12-11
- Contexto: a versão mais recente do TypeScript no registro npm é a 7.0.2. O `eslint-config-next@16.5.1` declara peer `typescript >=4.8.4 <6.1.0`.
- Decisão: manter TypeScript 5.9, faixa escolhida pelo `create-next-app`.
- Justificativa: a versão 7 fica fora do peer da configuração oficial de ESLint do Next.js. Atualizar exigiria forçar uma combinação não suportada.
- Alternativas consideradas: TypeScript 7 com `--legacy-peer-deps` ou `--force`.
- Consequências: a base permanece na linha 5.9 até que a configuração do Next.js declare suporte à linha seguinte.
- Status: adotada

### ADR-003 — pnpm como único gerenciador

- Data: 2026-12-11
- Contexto: não havia lockfile. O pnpm não estava no `PATH`, mas o Corepack do Node.js 24 conseguiu ativar o pnpm 12.29.0.
- Decisão: usar pnpm 12.29.0 e versionar apenas `pnpm-lock.yaml`.
- Justificativa: o projeto novo não tinha gerenciador definido, e a fase pede pnpm quando ele for compatível com o ambiente.
- Alternativas consideradas: npm, já disponível globalmente.
- Consequências: instalação, scripts e documentação usam pnpm. `package-lock.json` e `yarn.lock` ficam ignorados para evitar um segundo lockfile.
- Status: adotada

### ADR-004 — Diretório `src` e alias `@/`

- Data: 2026-12-11
- Contexto: a estrutura de referência separa a aplicação em `src/`.
- Decisão: gerar o projeto com `src/` e mapear `@/*` para `./src/*`.
- Justificativa: reduz imports relativos longos e coincide com os aliases esperados pelo shadcn/ui.
- Alternativas consideradas: código na raiz do repositório.
- Consequências: páginas ficam em `src/app`. Diretórios ainda sem código não foram criados vazios.
- Status: adotada

### ADR-005 — ESLint 10.17.0

- Data: 2026-12-11
- Contexto: o template instala ESLint na linha 10. O ESLint 9.39.5 ainda satisfaz os peers declarados por `eslint-plugin-import`, `eslint-plugin-jsx-a11y` e `eslint-plugin-react`, mas o próprio ESLint marca essa versão como sem suporte. O `eslint-config-next@16.5.1` aceita `eslint >=9`.
- Decisão: fixar o ESLint em 10.17.0, a versão estável suportada.
- Justificativa: acompanha o template do Next.js e a política de suporte do ESLint. Os limites superiores de peer dos três plugins transitivos não foram alterados com overrides, `--force` ou `--legacy-peer-deps`; o aviso de peer permanece visível.
- Alternativas consideradas: permanecer no ESLint 9.39.5 para silenciar o aviso de peer.
- Consequências: `pnpm peers check` continua reportando peer não atendido nesses plugins até que eles declarem suporte ao ESLint 10. A validação desta fase inclui executar o lint para confirmar que a configuração funciona.
- Revisão na Fase A.1 (2026-12-12): auditoria confirmou os três plugins transitivos originados diretamente de `eslint-config-next@16.5.1`: `eslint-plugin-import@2.32.0` (peer `^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9`), `eslint-plugin-jsx-a11y@6.10.2` (peer `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9`) e `eslint-plugin-react@7.37.5` (peer `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9.7`). Todos estão em suas versões estáveis mais recentes no registro npm, sem versão estável compatível com ESLint 10 publicada até o momento. Em contrapartida, `eslint@9.39.5` encontra-se oficialmente marcado como `deprecated` / sem suporte pelo projeto ESLint, enquanto `eslint-config-next@16.5.1` declara suporte a `eslint >=9.0.0`. Mantém-se `eslint@10.17.0` sem `overrides`, `--force` ou `--legacy-peer-deps`, aguardando atualização oficial dos três plugins.
- Status: adotada

### ADR-009 — Tipos do Node.js na linha 24

- Data: 2026-12-11
- Contexto: o template sugeriu `@types/node` na linha 20. O ambiente usa Node.js 24, e o Vitest 5.1.2 pede `@types/node` `^22` ou `>=24`.
- Decisão: usar `@types/node` na linha 24.
- Justificativa: alinha os tipos ao runtime e ao peer do Vitest sem saltar para a linha 26.
- Alternativas consideradas: manter `@types/node` 20, deixando o peer do Vitest sem atendimento.
- Consequências: os tipos seguem a linha do Node.js usada no desenvolvimento.
- Status: adotada

### ADR-006 — Configuração inicial do shadcn/ui

- Data: 2026-12-11
- Contexto: a interface futura deve partir do shadcn/ui, mas a Fase A não define identidade visual nem precisa de um catálogo de componentes.
- Decisão: executar `shadcn init` com a base `base`, o preset `nova` e variáveis CSS. Não adicionar componentes do registry. Manter Lucide como biblioteca de ícones da configuração.
- Justificativa: deixa o CLI pronto para adicionar componentes sob demanda e evita uma coleção não utilizada.
- Alternativas consideradas: base Radix; instalação de um conjunto inicial de componentes.
- Consequências: `components.json`, `src/lib/utils.ts` e os tokens provisórios de `globals.css` passam a existir. A fonte Geist e o preset neutro ficam como padrão técnico, sujeitos à Fase B. Dependências exigidas por essa inicialização, como `@base-ui/react`, `shadcn` e `tw-animate-css`, permanecem porque o CSS gerado as importa.
- Status: adotada

### ADR-007 — Vitest colocalizado

- Data: 2026-12-11
- Contexto: a fase pede testes reais da fundação, sem funções artificiais nem meta de cobertura.
- Decisão: usar Vitest 5.1.2 em ambiente `node`, com testes `*.test.ts` e `*.test.tsx` ao lado do código. O primeiro teste renderiza `TemporaryHome` via `renderToStaticMarkup`.
- Justificativa: o componente é síncrono e não depende de navegador. Isso evita jsdom e Testing Library enquanto a página não tiver interatividade.
- Alternativas consideradas: jsdom com Testing Library; teste apenas de uma função utilitária criada para esse fim.
- Consequências: a infraestrutura valida a configuração e o conteúdo real da página temporária. Testes de navegador ficam para quando a interface exigir.
- Revisão na Fase A.1 (2026-12-12): arquivo de configuração renomeado de `vitest.config.ts` para `vitest.config.mts` para eliminar o aviso do Vite 8.4.2 (`configLoader: 'native'`) sobre sintaxe ESM carregada como CommonJS, sem adicionar `"type": "module"` globalmente ao `package.json`. O `tsconfig.json` já inclui `**/*.mts`.
- Status: adotada

### ADR-008 — Tailwind CSS 4.3.5

- Data: 2026-12-11
- Contexto: o template fixou Tailwind e `@tailwindcss/turbopack` em 4.3.3. A correção estável mais recente da mesma linha é 4.3.5.
- Decisão: atualizar os dois pacotes em conjunto para 4.3.5.
- Justificativa: mantém o carregador do Turbopack e o Tailwind na mesma correção, sem mudar de linha maior.
- Alternativas consideradas: permanecer em 4.3.3.
- Consequências: os estilos continuam no modelo Tailwind 4, importado em CSS, sem `tailwind.config`.
- Status: adotada

## Fase B — 2026-12-12

A direção cromática índigo e o escopo do laboratório foram autorizados. A implementação estende a ADR-006 com o botão do registro shadcn e controles locais sobre HTML e Base UI. A rota isolada permite comparar a composição sem definir a navegação do produto. O modo automático usa CSS e o navegador só grava a escolha de tema. A tipografia, os ajustes de cor, a paisagem, as dimensões e os componentes descritos em `design-system.md` estão implementados como propostas em revisão.

## Propostas ainda não aprovadas

As propostas a seguir não são decisões adotadas e não estão implementadas:

- Identidade comercial definitiva.
- Painel definitivo de visão geral e módulos de estudo.
- Vade Mecum, legislação automatizada, biblioteca, anotações, questões, flashcards, revisão espaçada, planejamento e acompanhamento de desempenho.
- Inteligência artificial, embeddings e busca contextual.
- Banco de dados, autenticação, autorização, APIs externas, hospedagem, Docker, CI/CD e monetização.
- Expansão para outras áreas do conhecimento além do encaixe conceitual já descrito na visão.

## ADR-010 — Estrutura compartilhada da Fase C · 2026-12-12

Adotados grupo de rotas do App Router, páginas estáticas explícitas e configuração tipada única. Assim cada módulo pode evoluir isoladamente e URLs desconhecidas continuam sob responsabilidade do Next. O laboratório permanece independente. Preferências locais reutilizam a inicialização do tema. O diálogo Base UI foi estendido para aceitar controle externo e largura maior. O indicador de desenvolvimento fica à direita para liberar Configurações. Organização visual sujeita a aprovação.
