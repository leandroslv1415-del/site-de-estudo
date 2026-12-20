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

## 2026-12-15 — E.1 · Configuração e conexão com Supabase

- Adicionadas as fábricas Supabase publicável e administrativa exclusivas do servidor, configuração sob demanda e diagnóstico Data API sem dependência de tabelas. A secret key fica restrita ao servidor e a rotinas locais autorizadas.
- Fixados SDK 2.120.0, server-only 0.0.1 e CLI 3.6.0. Node mínimo ajustado para 22.18 para o SDK e a execução nativa do diagnóstico. Aprovada a instalação com lockfile congelado.
- Validada a configuração local da CLI, com diretório de migrations preparado e estratégia de geração de tipos a partir do esquema real. O aviso de peer do ESLint já existente continua registrado no projeto.
- Aprovados typecheck, lint, 31 testes Vitest, build de 15 rotas e git diff --check. Diagnóstico com configuração ausente retornou erro claro e esperado. Sonda HTTP com serviço local simulado conferiu aceitação, rejeição e ausência de credenciais na saída.
- Estado parcial. A criação do remoto, o vínculo e a validação real da Data API e do PostgreSQL aguardam o proprietário. Fluxo e diretrizes de segurança registrados no [guia Supabase](supabase.md).

## 2026-12-19 — E.1 · Finalização e validação remota

- CLI autenticada e vinculada ao projeto `zvsjngduzqjosbgevfep` (`us-west-2`, PostgreSQL `17.12.0.002`, `ACTIVE_HEALTHY`), correspondente à URL configurada em `.env.local`.
- Consulta não destrutiva `supabase db query "select 1 as ok" --remote --read-only` executada com sucesso, retornando `ok = 1`.
- Fase E.1 concluída. Acervo, código-fonte e fases anteriores preservados; sem commit ou push.

## 2026-12-19 — E.2 · Modelagem do banco legislativo

- Criada migration inicial `supabase/migrations/20261219173000_create_legal_acervo_schema.sql` com 7 tabelas (`legal_norms`, `legal_norm_occurrences`, `legal_devices`, `legal_device_versions`, `official_sources`, `ingestion_runs`, `legal_audit_items`), índices e RLS com privilégios mínimos.
- Estimativa determinística sobre `data/acervo-legislativo/` (`1.523` ocorrências, `249.234` dispositivos): `45,87 MB` de texto bruto, `98,17 MB` de heap, `44,17 MB` de índices, total estimado de `~147,34 MB` (compatível com o limite de `500 MB` do plano Free).
- Documentação criada em `docs/database-modeling.md`; `docs/roadmap.md` atualizado. Nenhuma migration aplicada ao remoto; acervo em `data/acervo-legislativo/` intacto; sem commit ou push.

## 2026-12-19 — E.3 (Etapa 1) · Migrations aplicadas e importação piloto

- Aplicadas migrations `20261219173000_create_legal_acervo_schema.sql` e `20261219173500_grant_service_role_legal_acervo.sql` no projeto remoto `zvsjngduzqjosbgevfep` (`supabase db push --remote --yes`), confirmando as 7 tabelas com `rowsecurity = true`.
- Implementado `scripts/legal-import/import_acervo.mjs` (determinístico, idempotente, em lotes, com `--dry-run`, `--limit`, `--occurrences` e registro em `ingestion_runs`).
- Piloto executado em 4 normas (`decreto-lei-4657-1942__p649_occ1`, `decreto-9830-2019__p658_occ1`, `lei-4410-1964__p19024_occ1`, `lei-8078-1990__p2689_occ1`, `691` dispositivos):
  - 1ª execução real: `4` normas, `4` ocorrências, `691` dispositivos, `691` versões inseridas (`9.951 ms`).
  - 2ª execução (idempotência): `versions_inserted = 0`, `versions_skipped = 691` (`9.217 ms`).
  - Contagem final no PostgreSQL remoto: `norms = 4`, `occurrences = 4`, `devices = 691`, `versions = 691`, `runs = 2`.
- Acervo em `data/acervo-legislativo/` preservado sem alterações; sem commit ou push. Aguardando aprovação para carga integral.

## 2026-12-19 — E.3 (Etapa 2) · Carga integral concluída

- Carga integral executada em `zvsjngduzqjosbgevfep` via `node scripts/legal-import/import_acervo.mjs --batch-size 200` (`run_id: c2448e40-5be7-43aa-8ee9-5c1a09deeb5b`, `3.488.541 ms` / ~58m 08s, `failed = 0`).
- Contagem final no PostgreSQL remoto: `legal_norms = 1.428`, `legal_norm_occurrences = 1.523`, `legal_devices = 249.234`, `legal_device_versions = 249.234` (`248.543` inseridas + `691` do piloto preservadas sem duplicação).
- Tamanho real medido no PostgreSQL: `185,52 MB` totais (`legal_norms: 0,50 MB`, `legal_norm_occurrences: 0,71 MB`, `legal_devices: 73,32 MB`, `legal_device_versions: 99,86 MB`), dentro do limite de `500 MB` do plano Free.
- Acervo em `data/acervo-legislativo/` preservado sem alterações; sem commit ou push. Fase E concluída.

## 2026-12-19 — F (Etapa 1) · Diagnóstico e arquitetura de fontes oficiais

- Sondagem real das fontes oficiais brasileiras: API de Dados Abertos do Senado Federal (`legis.senado.leg.br/dadosabertos`) ativa (`HTTP 200`, JSON, com URN LexML e publicações no DOU); LexML SRU bloqueado por verificação de segurança HTML; Câmara (`dadosabertos.camara.leg.br`) com timeout na sondagem e foco em proposições; Planalto com falha de conexão automatizada; INLabs/DOU voltado a downloads XML diários.
- Definida arquitetura de adaptadores em `src/lib/legal-sources/types.ts` e implementado `SenadoDadosAbertosAdapter` em `src/lib/legal-sources/senado-adapter.ts`, alinhado à tabela `official_sources`.
- Prova de conceito somente leitura (`scripts/legal-sources/poc_senado.mjs`) executada com sucesso para LINDB (`529744`), CDC (`549954`) e Decreto 9.830/2019 (`31008795`), sem alterações em `legal_devices` ou `legal_device_versions`.
- Documentação criada em `docs/legal-acervo/official-sources.md`; `docs/roadmap.md` atualizado. Sem commit ou push.

## 2026-12-19 — G (Etapa 1) · Enriquecimento piloto de `legal_norms` e sondagem de texto oficial

- Registrada a fonte `senado_dados_abertos` (`Dados Abertos do Senado Federal`) em `official_sources` via upsert idempotente.
- Criado `scripts/legal-sources/enrich_norms_senado.mjs` (somente-metadados, rate limit >= 180 ms, retry com backoff, registro em `ingestion_runs` e `legal_audit_items`).
- Piloto executado em 8 normas (`decreto-lei-4657-1942`, `lei-8078-1990`, `decreto-9830-2019`, `lei-10406-2002`, `lei-13105-2015`, `decreto-lei-2848-1940`, `decreto-lei-3689-1941`, `lei-9784-1999`):
  - `--dry-run`: `8/8` correspondências exatas (`10.834 ms`).
  - 1ª execução real (`run_id: 192adae5-74e7-40d4-a276-93ee9665388b`): `8` normas enriquecidas (`official_identifiers`, `publication_date`, `validation_status = 'official_metadata_linked'`), `0` erros (`11.331 ms`).
  - 2ª execução (idempotência, `run_id: 84de9ef4-e4bd-4f00-af2a-1d47dfcbaa64`): `0` alteradas, `8` ignoradas por idempotência (`5.461 ms`).
  - `legal_device_versions`: `249.234` versões preservadas intactas em `source_unverified`.
- Sondagem de texto oficial (Decreto 9.830/2019): `normas.leg.br/?urn=...` retornou HTML de SPA Angular (`66.586 bytes`), `urlPubOficial` (`pesquisa.in.gov.br`) retornou wrapper HTML (`1.133 bytes`), e rotas `/binario/{id}` e `/{id}/texto` no Senado retornaram `404`.
- `docs/roadmap.md` atualizado. Sem commit ou push. Aguardando aprovação para o lote das `1.428` normas.

## 2026-12-19 — G (Etapa 2) · Enriquecimento completo de metadados em `legal_norms`

- Atualizado `scripts/legal-sources/enrich_norms_senado.mjs` com paginação `.range(...)` (acima do limite padrão de 1.000 linhas), pré-checagem de idempotência antes da chamada HTTP e `withDbRetry` para escritas no Supabase.
- Executado lote integral (`run_id: 562e94c5-f086-454d-8043-00c7b1055226`, `923.505 ms` / `15m 25s`): `1.428` normas lidas, `1.257` enriquecidas, `8` ignoradas por idempotência (piloto), `151` não mapeadas/sem chaves, `6` não localizadas/ambíguas e `6` erros HTTP.
- Verificação no PostgreSQL remoto: `legal_norms` com `1.265` em `official_metadata_linked` e `163` em `unverified_against_official_sources`; `legal_audit_items` com `163` registros (`unmapped_species_or_missing_number_year: 151`, `http_error: 6`, `not_found: 4`, `ambiguous: 2`); `legal_device_versions` intacta com `249.234` versões em `source_unverified`.
- `docs/roadmap.md` atualizado; `data/acervo-legislativo/` preservado sem alterações; sem commit ou push.

## 2026-12-19 — I (Etapa 1) · Catálogo, busca e leitor hierárquico do Vade Mecum

- Criada camada `server-only` em `src/lib/vade-mecum/queries.ts` usando `createPublicSupabaseClient()` (respeitando RLS), com busca/filtros paginados no catálogo (`pageSize = 24`) e carregamento em lotes de 1.000 dispositivos ordenados por `device_order` apenas para a norma/ocorrência aberta.
- Substituído o placeholder em `src/app/(workspace)/vade-mecum/page.tsx` (+ `loading.tsx`) por catálogo paginado com busca por nome/número/ano/ementa, filtros por espécie e status de validação, badges discretos e links externos para `normas.leg.br`.
- Criado leitor hierárquico em `src/app/(workspace)/vade-mecum/[slug]/page.tsx` (+ `loading.tsx`, `not-found.tsx`) com tipografia `Georgia` (`font-reading`), índice lateral de estrutura (`parte`, `livro`, `titulo`, `capitulo`, `secao`, `subsecao`, `anexo`), alternância explícita entre múltiplas ocorrências (`?occ=...`) e aviso transparente de `source_unverified`.
- Validados `pnpm typecheck`, `pnpm lint` (0 erros, 1 aviso preexistente em `import_acervo.mjs`), `pnpm test` (`31/31`), `pnpm build` (rotas `◐ /vade-mecum` e `◐ /vade-mecum/[slug]` com `export const instant = false` para compatibilidade com `cacheComponents`) e verificação HTTP real em `next start` para `/vade-mecum`, `/vade-mecum?q=8078`, `decreto-lei-4657-1942`, `lei-8078-1990` e `decreto-9830-2019`.
- `docs/roadmap.md` atualizado; `data/acervo-legislativo/` intacto; sem commit ou push.

## 2026-12-19 — Fase I · Etapa 2 — Catálogo e leitura

- Confirmados por consulta pública ao Supabase os slugs de CF, CC, CPC, CDC, LINDB, CP, CPP, CLT, CTN e CTB. Os atalhos aparecem na primeira página sem filtros. Apelidos exatos usam o mesmo mapa e respeitam espécie e status. As categorias reiniciam a paginação.
- Leitor com coluna de até 70ch, índice retrátil com acompanhamento da rolagem, gaveta móvel e índice por artigos quando faltam divisões. Busca literal local sem distinção de caixa, com destaques e navegação por Enter e Shift+Enter. Preferências de 16 a 26 px e Georgia/Geist em localStorage.
- No Chrome local, Código Civil, CDC e CPC retornaram um resultado correto cada. Testados o filtro de leis complementares e os atalhos do CC e da LINDB. A busca por “Art.” encontrou 3.969 e 33 correspondências textuais respectivamente (inclui remissões). Testados avanço, troca de fonte e tamanho, persistência após recarga, modo foco e gaveta a 390 px sem transbordamento horizontal.
- Mantidos os textos provisórios, ocorrências separadas e links oficiais. Sem escrita no banco ou no acervo.

## 2026-12-19 — Fase J · Etapa 1 — Supabase Auth

- Entrada e cadastro em `/entrar`, troca do código PKCE em `/auth/callback` e retorno fixo a `/vade-mecum`. Saída da sessão atual por Server Action. O cabeçalho exibe iniciais ou Entrar dentro de Suspense. O catálogo e o leitor continuam públicos e usam o cliente de leitura anterior.
- `@supabase/ssr` 0.12.7 usa a chave publicável e cookies compartilhados com o navegador (SameSite=Lax, Secure em produção, acessíveis ao SDK JavaScript). O proxy renova a sessão via getClaims e evita cache compartilhado na presença de cookies de sessão. O servidor valida a identidade antes de exibir as iniciais.
- Configurações públicas reais de Auth retornaram HTTP 200 com cadastro e e-mail habilitados e confirmação automática desligada. Em Authentication → URL Configuration, conferir Site URL e autorizar `http://localhost:3000/auth/callback` e o equivalente HTTPS do ambiente publicado. Abrir o link no navegador do cadastro. Entrega de e-mail e troca real do código ainda não verificadas.
- Chrome em produção local a 390 px, sem erros de hidratação ou transbordamento nas páginas públicas testadas. HTTP 200 em /entrar, catálogo e LINDB. Cadastro, login, cookies Secure/Lax, recarga e saída testados com respostas de Auth simuladas em processo isolado. Nenhuma conta real criada.
- Typecheck, 36 testes e build aprovados. Lint sem erros, com aviso anterior de withRetry no importador.

## 2026-12-20 — Fase J (Etapa 1) · Reversão / pausa da autenticação

- Por decisão do usuário, a implementação inicial da Fase J (Supabase Auth) foi revertida/pausada para priorizar a organização geral da plataforma.
- Removidos: rotas `/entrar` e `/auth/callback`, `src/proxy.ts`, `src/components/shell/account.tsx`, arquivos de auth em `src/lib/supabase/` (`auth-config.ts`, `browser.ts`, `credentials.ts`, `credentials.test.ts`, `session.ts`), integração no cabeçalho (`src/app/(workspace)/layout.tsx` e `src/components/shell/chrome.tsx`) e a dependência `@supabase/ssr` do `package.json`/`pnpm-lock.yaml`.
- Preservados integralmente o Vade Mecum (`/vade-mecum` e `/vade-mecum/[slug]`), `createPublicSupabaseClient()`, Design System, App Shell original, banco remoto e `data/acervo-legislativo/`. Sem commit ou push.

## 2026-12-20 — Fase 3 · Implementação da camada editorial e curadoria inicial

- Criada e aplicada no Supabase remoto (`zvsjngduzqjosbgevfep`) a migration `supabase/migrations/20261220111000_create_legal_editorial_layer.sql`: extensões `pg_trgm` e `unaccent`, 7 tabelas editoriais (`legal_didactic_categories`, `legal_areas`, `legal_norm_editorial`, `legal_norm_areas`, `legal_norm_aliases`, `legal_norm_relations`, `legal_editorial_highlights`), funções `set_updated_at`, `normalize_legal_search` (`STABLE`), `build_norm_search_text` (`STABLE`), `check_legal_area_depth`, triggers de sincronização de `search_text` e aliases, índices GIN `pg_trgm`, RLS restrita a `reviewed` + colunas públicas e RPC `search_legal_norms` (`SECURITY DEFINER`).
- Criado helper `src/lib/vade-mecum/normalize.ts` + 13 testes em `src/lib/vade-mecum/normalize.test.ts` (todos aprovados).
- Criado e executado (2x para prova de idempotência) `scripts/legal-editorial/seed_editorial_initial.mjs`: `7` categorias, `16` áreas principais + `7` subáreas, `1.428` linhas em `legal_norm_editorial` (`1.378` `pending`, `50` `in_review`, `0` `reviewed`), `101` associações norma-área, `25` aliases normalizados, `10` relações (`1` `regulates` jurídica + `9` `related_to` didáticas) e `10` destaques `home_vade_mecum` (`in_review`).
- Validados no remoto: todas as 9 constraints (em transação com rollback), RLS como `anon` (curadoria `in_review` e colunas internas ocultas), RPC `search_legal_norms` (busca jurídica funcional sem vazamento de `in_review`) e promoção controlada `in_review` → `reviewed` com rollback.
- Acervo jurídico (`1.428` normas, `1.523` ocorrências, `249.234` dispositivos e `249.234` versões), `Reader` e UI atual preservados intactos.

## 2026-12-20 — Fase 4 · Aprovação editorial, busca jurídica e catálogo didático

- Auditoria e promoção editorial via `scripts/legal-editorial/promote_editorial_reviewed.mjs`: `49` aprovadas + `1` ajustada (`decreto-9830-2019`), totalizando `50` `reviewed` (`1.378` `pending`, `0` `in_review`), `101` associações norma-área, `25` aliases, `10` relações e `10` destaques `home_vade_mecum` em `reviewed`.
- Implementada busca jurídica em `src/lib/vade-mecum/search.ts` e `src/lib/vade-mecum/queries.ts` com expansão determinística de ano de 2 dígitos (`00–29` → `2000–2029`, `30–99` → `1930–1999`), ranking em 9 níveis e integração à RPC `search_legal_norms`.
- Reestruturado `/vade-mecum` como hub didático (busca, 10 destaques do banco, 8 áreas em destaque, 4 coleções e entrada para todo o acervo) e criadas rotas `/vade-mecum/areas`, `/vade-mecum/areas/[areaSlug]`, `/vade-mecum/colecoes/[colecao]` e `/vade-mecum/todas`, além de `src/components/vade-mecum/norm-card.tsx`.
- Validados `next typegen`, `pnpm typecheck`, `pnpm lint` (`0` erros), `pnpm test` (`51/51` em `8` arquivos), `pnpm build` (`20/20` páginas), `git diff --check`, `12` rotas reais (`HTTP 200`) e `19/19` buscas obrigatórias retornando a norma esperada em 1º lugar. `Reader` e acervo jurídico preservados intactos.

## 2026-12-20 — Fase 5 · Refinamento final, relações e fechamento do Vade Mecum

- Removidos `src/lib/vade-mecum/codes.ts` e `src/lib/vade-mecum/codes.test.ts` após confirmar ausência de dependências na UI e na busca.
- Integrada seção discreta `Legislação relacionada` abaixo do `Reader` em `src/app/(workspace)/vade-mecum/[slug]/page.tsx` via `src/lib/vade-mecum/relations.ts` e `fetchNormDetail()` (query paralela com ocorrências, sem N+1), diferenciando relações jurídicas (`Regulamenta`, `Regulamentada por`, `Altera`, `Alterada por`) e didáticas (`Relacionada a`, `Especializa`), limitada a 8 itens.
- Atualizado `src/app/(workspace)/vade-mecum/loading.tsx` para refletir a Home Hub e adicionado `notFound()` para subárea inválida (`?sub=...`) em `src/app/(workspace)/vade-mecum/areas/[areaSlug]/page.tsx`.
- Adicionados testes em `src/lib/vade-mecum/relations.test.ts`; validados `next typegen`, `pnpm typecheck`, `pnpm lint` (`0` erros), `pnpm test` (`51/51` em `8` arquivos), `pnpm build` (`20/20` páginas), `git diff --check` e `14` rotas reais (`HTTP 200`, `missing=[]`). Reorganização didática do Vade Mecum encerrada.

## 2026-12-20 — Estudo Ativo (Fase 1) · Autenticação e estrutura pessoal

- Instalado `@supabase/ssr@0.12.7`; criados `src/lib/supabase/auth-config.ts`, `src/lib/supabase/browser.ts`, `src/lib/supabase/server.ts`, `src/proxy.ts`, `/entrar` (`page.tsx` + `auth-form.tsx` com entrar, criar conta e recuperação de senha), `/auth/callback` e `src/components/shell/account.tsx` integrado ao `Header` via `<Suspense>` sem bloquear rotas públicas.
- Criada e aplicada no remoto (`zvsjngduzqjosbgevfep`) a migration `supabase/migrations/20261220134000_create_personal_study_schema.sql`: `user_favorite_norms` (PK composta `(user_id, norm_id)`), `user_device_notes` (1 nota texto simples por usuário/dispositivo, máx. 8.000 chars) e `user_device_highlights` (âncora por `device_id` + `device_version_id`, `selected_text`, offsets, prefix/suffix e 5 cores), com RLS estrita (`auth.uid() = user_id`, default `auth.uid()`) e `set_updated_at()`.
- Validados no Supabase remoto com usuários efêmeros (removidos ao final): Auth (login válido/inválido, logout), RLS (`userB` e `anon` bloqueados de ler/alterar/impersonar `userA`) e integridade (rejeição de favorito duplicado, nota vazia, offset/cor inválidos e FKs inexistentes).
- Validados `next typegen`, `pnpm typecheck`, `pnpm lint` (`0` erros), `pnpm test` (`54/54` em `9` arquivos), `pnpm build` (`22/22` páginas), `git diff --check` e rotas `/`, `/entrar`, `/vade-mecum`, `/vade-mecum/lei-10406-2002`, `/vade-mecum/decreto-lei-2848-1940`, `/anotacoes` (`HTTP 200`) e `/auth/callback` (`307`).

## 2026-12-20 — Estudo Ativo (Fase 2) · Favoritos e anotações no Reader

- Aplicada migration `supabase/migrations/20261220140000_fix_highlights_device_version_fk.sql` adicionando `unique (id, device_id)` em `legal_device_versions` e FK composta `(device_version_id, device_id)` em `user_device_highlights` (comprovada rejeição `23503` para pares incompatíveis).
- Criados `src/lib/study/validation.ts`, `src/lib/study/validation.test.ts`, `src/lib/study/personal-reader.ts` (zero queries pessoais para anônimos; 1 query agregada de notas por `occurrence_id` para autenticados), Server Actions em `src/app/(workspace)/vade-mecum/[slug]/actions.ts`, `src/components/vade-mecum/favorite-norm-button.tsx` e `src/components/vade-mecum/device-note-panel.tsx`.
- Integrados ao `Reader` (`src/app/(workspace)/vade-mecum/[slug]/reader.tsx` e `page.tsx`): botão discreto de favorito no cabeçalho e ação de anotação por dispositivo (painel lateral no desktop, drawer no mobile), preservando leitura pública, anchors `dev-{order}` e busca interna.

## 2026-12-20 — Estudo Ativo (Fase 3) · Grifos persistentes no Reader

- Removido `router.refresh()` de `src/components/vade-mecum/favorite-norm-button.tsx` (estado local otimista com reversão em erro).
- Criados `src/lib/study/highlights.ts` e `src/lib/study/highlights.test.ts` (5 cores, detecção de sobreposição, reconciliação por offsets/contexto `prefixText`/`suffixText` sem excluir dados antigos e segmentação pura para React) e ampliado `src/lib/study/validation.ts` (`MAX_HIGHLIGHT_LENGTH = 4000`, `validateHighlightInput`).
- Exposto `device_version_id` em `NormDeviceItem` (`src/lib/vade-mecum/queries.ts`) e adicionada consulta paralela de `user_device_highlights` em `src/lib/study/personal-reader.ts` (zero queries pessoais para anônimos).
- Implementadas Server Actions `createHighlightAction`, `updateHighlightColorAction` e `deleteHighlightAction` em `src/app/(workspace)/vade-mecum/[slug]/actions.ts`, validando sessão, pertencimento da versão ao dispositivo, correspondência exata do trecho e ausência de sobreposição.
- Criado `src/components/vade-mecum/highlight-popover.tsx` e integrado ao `Reader` (`src/app/(workspace)/vade-mecum/[slug]/reader.tsx` e `page.tsx`) com `DeviceRow` memoizado, seleção em dispositivo único, edição/exclusão por clique no grifo e coexistência com busca interna, `ArticleText`, notas e âncoras `dev-{order}`.
- Validados `pnpm test` (`65/65` em `11` arquivos), testes remotos no Supabase com usuários efêmeros (criação, troca de cor, exclusão, isolamento RLS e rejeições `23503`/`23514`), `next typegen`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `git diff --check` e rotas reais em `next start`.

## 2026-12-20 — Estudo Ativo (Fase 4) · Central de estudo pessoal (`/anotacoes`) e fechamento

- Substituído o placeholder de `src/app/(workspace)/anotacoes/page.tsx` pela central pessoal autenticada `Meus estudos`, com redirecionamento seguro para `/entrar?next=/anotacoes` via `safeNextPath` para visitantes anônimos.
- Criados `src/lib/study/personal-hub-format.ts`, `src/lib/study/personal-hub-format.test.ts` e `src/lib/study/personal-hub.ts`: 3 consultas agregadas paralelas (`user_favorite_norms`, `user_device_notes`, `user_device_highlights`) + 1 consulta em lote à camada `legal_norm_editorial` (`curation_status = 'reviewed'`), paginação server-side (`HUB_PAGE_SIZE = 12`), deep links `#dev-{device_order}` e detecção de grifos de versão anterior (`Criado em versão anterior`) ou não reconciliados (`Trecho pode ter sido alterado`) sem ocultar dados pessoais.
- Criados `src/app/(workspace)/anotacoes/actions.ts` (`removeFavoriteFromHubAction`, `loadMoreFavoritesAction`, `loadMoreNotesAction`, `loadMoreHighlightsAction`) e `src/components/study/personal-study-hub.tsx` (abas `Todos`, `Favoritos`, `Anotações`, `Grifos` com contagens, remoção local de favoritos, estados vazios e CTA para `/vade-mecum`).
- Validados em navegador real (Chrome headless via CDP contra `next start` com usuários efêmeros removidos ao final): Fluxos A–E completos (redirecionamento anônimo, estado vazio, favorito sem `router.refresh()`, nota + deep link `#dev-*`, seleção/persistência/edição/remoção de grifo, remoção de favorito na central, isolamento RLS entre usuário A e B), massa de teste (10 favoritos, 20 notas, 30 grifos + `Carregar mais`), responsividade `360px`–`1920px` sem overflow horizontal e modo escuro.
- Validados `next typegen`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (`68/68` em `12` arquivos), `pnpm build` e `git diff --check`. Bloco **Estudo Ativo no Vade Mecum** encerrado.
