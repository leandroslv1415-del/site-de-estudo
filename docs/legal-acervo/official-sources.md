# Fontes Governamentais Oficiais e Arquitetura de Adaptadores (Fase F)

Este documento registra o diagnóstico real das fontes governamentais brasileiras de legislação e a arquitetura de adaptadores independentes por fonte para a plataforma.

## 1. Matriz comparativa das fontes investigadas

| Fonte | Endpoint / Protocolo | Disponibilidade observada (19/12/2026) | O que entrega | Limitações e observações |
| --- | --- | --- | --- | --- |
| **Senado Federal — Dados Abertos** | REST JSON/XML (`https://legis.senado.leg.br/dadosabertos/legislacao/...`) | **Ativa (HTTP 200, ~300–1700 ms)** | Metadados completos, identificador interno, **URN LexML** (`normas.leg.br/?urn=...`), datas de assinatura, publicações no DOU (`urlPubOficial`, `idBinario`, `mime`), ementa e apelidos. | Rate limit recomendado de 10 req/s; não entrega o texto articulado dispositivo-a-dispositivo diretamente no JSON de detalhe. |
| **LexML Brasil (SRU)** | SRU XML (`https://www.lexml.gov.br/busca/SRU`) | **Bloqueada por WAF/anti-bot** (HTTP 200 retornando HTML *"Verificação de segurança — Senado Federal"*) | Metadados Dublin Core e URN LexML quando acessível. | Inviável para consumo automatizado direto sem navegador/exceção; a URN LexML já é obtida via API do Senado. |
| **Câmara dos Deputados — Dados Abertos** | REST JSON (`https://dadosabertos.camara.leg.br/api/v2/proposicoes`) | **Timeout (>10 s)** na sondagem | Proposições legislativas (PL, PEC, MPV), tramitações, autores, votações e `urlInteiroTeor`. | Focada em **proposições** em tramitação, não em normas federais consolidadas/vigentes. |
| **Portal da Legislação do Planalto** | HTML (`https://www.planalto.gov.br/ccivil_03/...`) | **Falha de rede/bloqueio (`fetch failed`)** na sondagem automatizada | Texto compilado/consolidado em HTML (quando acessível via navegador). | Sem API pública estruturada; sujeito a bloqueio automatizado e HTML heterogêneo. |
| **Diário Oficial da União (INLabs / Imprensa Nacional)** | Arquivos XML diários (`https://inlabs.in.gov.br`) / SOAP (`ConectaGov`) | **Requer credenciamento/download em lote** | Publicações diárias originais do DOU (Seções 1, 2 e 3) em XML. | Não é uma API de consulta por norma consolidada; útil para monitoramento incremental futuro (Fase H). |

## 2. Arquitetura de adaptadores independentes

A arquitetura foi definida em [`src/lib/legal-sources/types.ts`](../../src/lib/legal-sources/types.ts) com os seguintes princípios:

- **Interface única (`OfficialSourceAdapter`):** cada fonte implementa `fetchNormMetadata(query)` retornando `OfficialSourceFetchResult` com `ok`, `sourceCode`, `queriedAt` (ISO-8601), `requestUrls`, `httpStatus`, `durationMs`, `data` e `error`.
- **Conexão com `official_sources`:** cada adaptador declara `source: OfficialSourceRecord` (`code`, `name`, `base_url`, `active`), espelhando exatamente as colunas da tabela `public.official_sources` criada na Fase E.2.
- **Rate limiting e resiliência:** controle de intervalo mínimo por adaptador (`minIntervalMs`), `AbortSignal.timeout` e tratamento explícito de erros HTTP/rede sem lançar exceções não tratadas.
- **Imutabilidade na Fase F:** os adaptadores operam em modo somente leitura; nenhuma escrita em `legal_devices` ou `legal_device_versions` ocorre nesta fase (reservado à Fase G).

## 3. Prova de conceito executada (`SenadoDadosAbertosAdapter`)

Implementada em [`src/lib/legal-sources/senado-adapter.ts`](../../src/lib/legal-sources/senado-adapter.ts) e validada via [`scripts/legal-sources/poc_senado.mjs`](../../scripts/legal-sources/poc_senado.mjs) (somente leitura) com 3 normas:

- **LINDB (Decreto-Lei 4.657/1942):** HTTP `200`, `sourceId: 529744`, `urn:lex:br:federal:decreto.lei:1942-09-04;4657`, `4` publicações no DOU.
- **CDC (Lei 8.078/1990):** HTTP `200`, `sourceId: 549954`, `urn:lex:br:federal:lei:1990-09-11;8078`, `3` publicações no DOU.
- **Decreto 9.830/2019:** HTTP `200`, `sourceId: 31008795`, `urn:lex:br:federal:decreto:2019-06-10;9830`, `1` publicação no DOU.
