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

## 2026-12-13 — D.1 em revisão

- Fonte não rastreada, inicialmente sem regra de exclusão. Protegidos original, ambiente Python, caches e resultados. Hash SHA-256 conferido antes e depois. Nenhum arquivo do frontend alterado.
- Python do PATH era atalho do Windows. Usado runtime local 3.12.16 com venv. pdftotext não disponível e tentativa de importação antes de terminar a instalação falhou. Poppler renderizou páginas e PDFium conferiu texto. Uma expressão exploratória falhou por conversão de caracteres no PowerShell e outra emitiu aviso de escape. Repetida a busca com UTF-8. Pip informou atualização disponível, sem atualização. Git avisou normalização LF/CRLF.
- Conferidas árvore de páginas e 1.156 marcadores. Métricas em 707 páginas e 17 complementares fora da amostra. Comparação visual em 13 páginas e prova local em quatro. Nenhum tachado confirmado. [Diagnóstico](legal-acervo/diagnostic.md) e [estratégia](legal-acervo/extraction-strategy.md).
- Scripts executados, pip check e testes JS aprovados (12 testes), typecheck, lint e build aprovados. Sem extração integral, atualização jurídica, compromisso de vigência, commit ou avanço para D.2.
- Quatro JSON locais válidos em UTF-8. Porta 3000 recusou conexão. Em servidor de produção temporário restrito a 127.0.0.1:3191, HEAD retornou 200 na raiz e 404 nos caminhos do PDF e do JSON da amostra. Servidor temporário encerrado.

## 2026-12-13 — Fase D.2 · Desenvolvimento do extrator legislativo

- Implementado extrator determinístico em `scripts/legal-extraction/extractor.py` (versão `0.2.0-d2`, esquema `d2.v1`) usando PyMuPDF `2.2` e `psutil` `7.2.2`, sem alterar o frontend ou dependências JavaScript.
- Suporte a seleção explícita de páginas/intervalos (`--pages`), lotes configuráveis (`--batch-size`), gravação progressiva em JSON Lines (`records.jsonl`), checkpoint atômico (`checkpoint.json`), retomada (`--resume`), prevenção de duplicidades por ID determinístico SHA-256 e verificação de integridade do PDF original (`a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705`).
- Implementados testes unitários e de integração em `scripts/legal-extraction/test_extractor.py` (4/4 aprovados, incluindo interrupção e retomada sem duplicidades).
- Executada extração amostral nas 21 páginas prioritárias e fora de calibração (`145-146,375,439,649,653-658,666-667,1228,1589,2689,2800,9626-9627,10000,26100`) em `1,586 s` com pico de `99,81 MiB` de RSS.
- Validações aprovadas: `unittest` (4/4), `pip check`, `pnpm typecheck`, `pnpm test` (12/12), `git diff --check`. Sem commits ou avanço para a Fase D.3.

## 2026-12-13 — Fase D.2.1 · Revisão corretiva do extrator

- Revisados checkpoints e recuperação em `scripts/legal-extraction/extractor.py`: adicionada validação de `extractor_version` e `schema_version` no `checkpoint.json`, recuperação de linha parcial truncada em `records.jsonl` (`_recover_jsonl`) e deduplicação por `id` na retomada.
- Adicionada detecção de ambiguidade de layout multicoluna/tabular (`multicolumn_or_table_layout`) na ordenação visual sem descartar fragmentos.
- Ampliados os testes em `scripts/legal-extraction/test_extractor.py` (7/7 aprovados), incluindo recuperação de escrita parcial, equivalência com execução contínua, rejeição de checkpoint incompatível e PDF sintético para tachado, sublinhado e divisória.
- Documentados esquema `d2.v1`, comandos, dependências e checkpoints em `docs/legal-acervo/extraction-strategy.md`.
- Validações finais aprovadas: `unittest` (7/7), `pip check`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12/12), `pnpm build` e `git diff --check`. Sem commits ou avanço para a Fase D.3.

## 2026-12-13 — Fase D.3 · Identificação e separação das normas jurídicas

- Implementado separador determinístico `scripts/legal-extraction/separator.py` (`0.3.0-d3`, esquema `d3.v1`) consumindo `records.jsonl` (`d2.v1`) sem depender do PDF.
- Implementados testes em `scripts/legal-extraction/test_separator.py` (transição LINDB → Decreto 9.830/2019 na página 658, intervalos descontínuos, duplicidades e invariante sem perdas).
- Executado sobre a amostra de 21 páginas (942 registros): 15 normas identificadas, 235 fragmentos associados, 342 editoriais, 365 pendentes (`zero_loss_ok: true`), 8 inconsistências registradas.
- Validações aprovadas: `unittest` (10/10), `pip check`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12/12), `pnpm build` e `git diff --check`. Sem commits ou avanço para a Fase D.4.

## 2026-12-13 — Fase D.4 · Estruturação dos dispositivos legais

- Implementado estruturador determinístico `scripts/legal-extraction/structurer.py` (`0.4.0-d4`, esquema `d4.v1`) consumindo `d3-runs` sem acesso ao PDF, gerando `dispositivos.json` canônico e `texto.md` derivado.
- Implementados testes em `scripts/legal-extraction/test_structurer.py` (hierarquia, `Art. 10-A`, `revogado`/`vetado`, deshifenização, anexos, JSON↔Markdown e fluxo completo E2E nas páginas contínuas `649-667`).
- Na amostra contínua `649-667` (LINDB + Decreto 9.830/2019, 781 registros): `637` associados (81,6%), `137` editoriais (17,5%), apenas `7` pendentes (`0,9%`), contra `38,7%` pendentes na amostra descontínua da D.3; `218` dispositivos estruturados (`111` LINDB, `107` Decreto 9.830/2019).
- Validações aprovadas: `unittest` (12/12), `pip check`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12/12), `pnpm build` e `git diff --check`. Sem commits ou avanço para a Fase D.5.

## 2026-12-13 — Fase D.5 · Extração integral do acervo legislativo

- Executado pipeline integral sobre todas as 30.655 páginas em `data/legal-extraction/d5-full/`:
  - `extractor.py --pages "1-30655" --batch-size 500`: `218,72 s`, pico `457,4 MiB` RSS, `1.062.114` registros.
  - `separator.py`: `825.823` associados (77,75%), `103.346` editoriais (9,73%), `132.945` pendentes (12,52%), `zero_loss_ok: true`, `4.412` ocorrências, `1.566` inconsistências.
  - `structurer.py`: `4.412` normas/ocorrências processadas, `247.884` dispositivos estruturados.
- Validações aprovadas: `unittest` (12/12), `pip check`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12/12), `pnpm build` e `git diff --check`. PDF original preservado; sem commits ou avanço para a D.6.

## 2026-12-13 — D.5 · Reexecução e conferência por identificador

A execução anterior foi preservada e substituída como referência por [esta reexecução](legal-acervo/full-run.md). Detectadas citações e índices como falsas normas. Ajustados o perfil de separação, títulos multilinha, notas, hierarquia, encerramento e a recuperação de erro de permissão no checkpoint. Validada visualmente a p. 19.024 e processada a amostra 19.024–19.029 antes da reextração completa.

- 30.655 páginas, 158 sem texto, nenhuma falha de página. SHA-256 do original preservado e JSONL idêntico ao anterior.
- 1.062.114 IDs conferidos individualmente, 1.428 IDs normativos provisórios, 1.523 ocorrências e 249.234 nós. Catálogo e verificação em `data/legal-extraction/d5-rerun/`. Usar `d3-final/`.
- 15 testes Python, pip check, typecheck, lint, 12 testes Vitest e build aprovados. Git diff --check com aviso LF/CRLF preexistente em .gitignore.
- Processamento concluído com pendências de classificação, incluindo 104.021 fragmentos e 166 ocorrências parciais. Sem validação oficial, alteração do frontend, commit, publicação ou início da D.6.

## 2026-12-13 ? D.6/D.7 ? Consolida??o t?cnica e arquivamento do PDF

- Publicada a refer?ncia local em `data/acervo-legislativo/` com 1.428 IDs normativos provis?rios, 1.523 ocorr?ncias e 249.234 n?s, dos quais 55.797 artigos. Reutilizadas as sa?das finais da D.5 com links f?sicos NTFS e verificados os 1.062.114 fragmentos antes e depois da retirada do PDF.
- Preservados 95 grupos divergentes, 166 ocorr?ncias parciais, 104.021 fragmentos pendentes, 458 sinais hist?ricos e 25.149 conflitos de identificador-base. Conferidas 158 p?ginas sem texto e registradas 23 candidatas ? revis?o de conte?do em imagem.
- Arquivado o original de 125.485.166 bytes em `../backup-acervo-legislativo/`. O SHA-256 permaneceu a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705. Confirmada a aus?ncia do original no projeto.
- Su?te Python padr?o com 11 testes aprovados e cinco testes opcionais da edi??o real dispensados. Em execu??o separada usando o arquivo arquivado, 16 testes aprovados. O verificador integral em modo somente leitura e o pip check passaram.
- Refer?ncia, instru??es e limita??es registradas no [relat?rio de consolida??o](legal-acervo/consolidation.md). A Fase E permanece pendente e a valida??o jur?dica integra a Fase G.
- Com o PDF arquivado, passaram pnpm typecheck, pnpm lint, pnpm test (12/12), pnpm build (15 p?ginas geradas) e git diff --check. O Git mant?m altera??es locais nos scripts, na documenta??o e no ignore. Os arquivos do acervo continuam fora do rastreamento.
