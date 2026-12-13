# Consolidação do acervo · D.6/D.7

O diretório de referência é `data/acervo-legislativo/`. A consolidação usa os resultados finais da D.5 em `data/legal-extraction/d5-rerun/d3-final/` e o JSONL bruto de `d2/`. As 1.523 ocorrências e os textos estruturados conservam o conteúdo e os identificadores dessa execução. O acervo está integralmente no estado `unverified_against_official_sources`.

## Formato de intercâmbio

- `manifest.json` registra origem, versões, esquemas, hashes, chaves e contagens.
- `catalogo.json` lista uma linha por ocorrência, com metadados, páginas, estado de extração, estado de validação e caminhos relativos. `catalogo-base.json` conserva os metadados usados pelo verificador.
- `normas/<occurrence_id>/dispositivos.json` é a representação canônica. `texto.md` é derivado. `metadata.json` e `fragments.jsonl` permitem seguir a origem da ocorrência e dos dispositivos.
- `pages.jsonl`, `d2/` e `auditoria/` conservam o inventário de páginas, os registros brutos, os destinos editoriais, as pendências e a evidência de validação. O catálogo aponta somente para pastas de ocorrências.
- Os arquivos volumosos usam links físicos NTFS para a D.5. Ambas as árvores abrem diretamente, inclusive se um dos nomes for removido. Uma edição no próprio arquivo afetaria ambos os nomes. Gere futuras alterações em outro diretório, com arquivos novos. Preserve este acervo como fotografia da extração.

## Integridade e pendências

O verificador conferiu 30.655 páginas e 1.062.114 IDs de fragmento com exatamente uma destinação. Validou JSON e JSONL em UTF-8, páginas e texto bruto por ID, catálogo e arquivos de cada ocorrência, relações entre dispositivos, coordenadas de origem e Markdown regenerado. Todas as métricas coincidiram com a D.5.

| Medida | Total |
| --- | ---: |
| IDs normativos provisórios | 1.428 |
| Ocorrências | 1.523 |
| Nós estruturados, inclusive divisões e textos soltos | 249.234 |
| Artigos | 55.797 |
| Fragmentos associados | 791.812 |
| Fragmentos editoriais | 166.281 |
| Fragmentos pendentes | 104.021 |
| Ocorrências parciais | 166 |
| Ocorrências sem confirmação de completude | 1.357 |
| Grupos repetidos com hashes de texto distintos | 95 |
| Sinais históricos candidatos | 458 |

Foram auditados os 25.149 conflitos de identificador-base. As evidências se sobrepõem. Há 11.352 casos com ancestral que recebeu sufixo, 9.255 sob anexo, 6.434 com pai diferente do primeiro registro, 2.797 com texto equivalente ao primeiro após ajuste de espaços, 14 sinalizados como possível citação, um com nota de redação e 6.790 indeterminados. As alíneas e os itens concentram 15.885 casos. O arquivo `auditoria/conflitos-dispositivos.jsonl` registra a ocorrência, o ID, o primeiro registro comparável, o pai e a origem. A evidência aponta candidatos para revisão, sem certificar causa jurídica, versão ou equivalência.

Use `occurrence_id` mais `id` como chave técnica de dispositivo. Os sufixos servem à unicidade local. Preserve separadamente o `norm_id` provisório, a identidade oficial futura e a versão textual. A tabela de duplicidades guarda as 95 divergências sem mesclar ocorrências. O diretório de auditoria guarda candidatos de classificação e conteúdo editorial fora dos arquivos a importar. Fragmentos já associados também podem precisar de reclassificação oficial.

## Páginas sem camada textual

As 158 páginas registradas pela D.5 foram renderizadas em escala de cinza com 300 px de largura. As 94 imagens distintas foram agrupadas por hash de raster e seus representantes foram conferidos em quatro mosaicos. Classificação visual preliminar em duas capas, um guia editorial, 63 páginas visualmente vazias, 69 divisórias, 21 páginas com possíveis anexos, tabelas ou diagramas e duas páginas com possível texto normativo em imagem (físicas 15.004 e 28.597).

`auditoria/paginas-sem-texto/classificacao.json` registra páginas e candidatos à recuperação, com ocorrências vizinhas quando disponíveis. Os materiais de imagem permanecem recuperáveis a partir do backup. A consolidação não executou OCR.

## Arquivamento e reprodução

O PDF original de 125.485.166 bytes foi movido para a pasta irmã `../backup-acervo-legislativo/`. O SHA-256 antes e depois foi `a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705`. O registro local `auditoria/backup-pdf.json` guarda o caminho absoluto do backup e os hashes.

Para verificar o acervo em modo somente leitura, a partir da raiz do projeto

```powershell
.venv/Scripts/python.exe scripts/legal-extraction/verify_run.py data/acervo-legislativo --directory . --catalog-name catalogo-base.json --check-consolidated
.venv/Scripts/python.exe -m unittest discover -s scripts/legal-extraction -v
```

Os testes sobre a edição real são opcionais. Para habilitá-los explicitamente, defina `LEGAL_PDF_TEST_SOURCE` com o caminho do arquivo arquivado. O comando normal usa somente dados sintéticos e fixtures locais, inclusive um PDF criado em memória. A inspeção, extração e testes integrais históricos são as únicas rotinas que precisam da edição original.

## Encaminhamento para a Fase E

Importe de forma idempotente a partir do manifesto, do catálogo e do JSON canônico. Preserve as chaves por ocorrência, as relações com a origem e os estados sem validação oficial. Mantenha os arquivos de auditoria fora do corpo legislativo publicado e os pares divergentes disponíveis à revisão. A Fase G concentrará a conferência, correção e atualização jurídica perante fontes oficiais.
