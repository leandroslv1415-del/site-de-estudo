# Extração integral D.5 · 13/12/2026

A referência local desta execução é `data/legal-extraction/d5-rerun/`. Os diretórios anteriores foram preservados. O catálogo antigo de 4.412 ocorrências misturava citações e entradas de índice com atos. Dentro da nova execução, `d3/` é uma tentativa intermediária de 1.544 ocorrências. Usar **d3-final/** e o catálogo da raiz da execução.

## Reprodução local

Em PowerShell, na raiz, use um destino **novo**. A D.2 sem retomada substitui os registros do destino. A D.3 pressupõe saída vazia. O perfil é específico do SHA-256 a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705.

```powershell
$py = '.venv/Scripts/python.exe'
$s = 'scripts/legal-extraction'
$x = 'data/legal-extraction/d5-new'
if (Test-Path $x) { throw 'Use um destino novo' }
& $py $s/extractor.py --out-dir $x/d2 --pages 1-30655 --batch-size 500
if ($LASTEXITCODE) { throw 'Falha em D.2' }
& $py $s/separator.py --base-pdf --input $x/d2/records.jsonl --out-dir $x/d3-final
if ($LASTEXITCODE) { throw 'Falha em D.3' }
& $py $s/structurer.py --d3-dir $x/d3-final
if ($LASTEXITCODE) { throw 'Falha em D.4' }
& $py $s/verify_run.py $x --directory d3-final
```

Apenas D.2 usa o PDF. Para retomar essa etapa, confira origem, checkpoint e último lote persistido antes de repetir o comando de D.2 com `--resume`. D.3 e D.4 podem ser refeitas a partir do JSONL, sem OCR. O catálogo inclui caminhos relativos aos quatro arquivos de cada ocorrência. Os textos continuam sem validação oficial.

## Controles e limitações

- Amostra física 19.024–19.029, seis lotes unitários, 139 IDs distintos. Na imagem da p. 19.024, Lei 4.410/1964, três artigos, dois parágrafos do art. 1º, encerramento e nota de publicação. O encerramento passou a texto solto e a nota ficou fora do corpo. O art. 11 e o parágrafo único do art. 15 da Lei 4.511/1964 cruzam lotes. A Lei 4.594/1964 termina truncada na amostra e foi marcada como parcial.
- D.2 manteve d2.v1 e recebeu repetição limitada para falhas de permissão na troca atômica. O Windows negou a troca na p. 9.500. Conferidos origem, histórico e contagem acumulada antes de promover o checkpoint temporário e retomar. SHA-256 do JSONL idêntico ao anterior, 0bedc0a58926f30e24c3cf1b0ba917e1297ed7143b23d14ce256625310c79530.
- D.3 lê em ordem física e conserva a ocorrência aberta entre lotes. Grava os fragmentos no fechamento. Mantém as listas de revisão e o catálogo em memória. Combina tipografia, posição, espécie e faixas desta edição. Reúne linhas de título sem eliminar IDs. Exemplos de controle incluem dois atos na p. 8.878, regimentos nas pp. 9.108 e 9.186 e resolução em vermelho na p. 30.432.
- Índices são editoriais. Súmulas, enunciados, jornadas e exposições de motivos em blocos delimitados ficam para revisão. As faixas não substituem conferência de limites. Cores, recuos, notas quebradas, citações, anexos e tabelas ainda podem provocar erros. Uma lacuna física interrompe a associação por cautela. Ausência de texto não prova página em branco.
- D.4 limpa níveis descendentes ao abrir um nível irmão. Texto solto e divisões estruturais entram na contagem de nós. O texto bruto prevalece sobre junções ou deshifenizações. O identificador de dispositivo é local à ocorrência. Os estados de revogação e veto são indícios textuais.
- O verificador recompõe os IDs D.2, compara página e SHA-256 do texto por ID, consome cada ID uma vez, compara as referências D.4 com página e caixa, exige pais anteriores e compara Markdown regenerado. Cabeçalho e continuações pertencem aos metadados, fora da árvore. Falha na primeira divergência estrutural. A memória cresce com a quantidade de IDs.
- `pages.jsonl` registra cada página. `verification.json` consolida os indicadores. `repeated.json` compara hashes das linhas associadas por ocorrência, sensíveis a formatação. `d3-final/auditoria/` mantém destinos editoriais, pendências, inconsistências e revisão por ocorrência. O histórico candidato é a união de sinais de redação anterior ou dada e traços gráficos. Não estabelece versões ou vigência.
- IDs sem espécie ou ano suficientemente identificados podem colidir ou separar o mesmo ato. A espécie genérica exige conferência. Nenhuma ocorrência é certificada completa. A contagem de IDs é operacional. A D.6 permanece pendente de autorização.

## Resultados verificados

62 lotes de até 500 páginas. Das 30.655 páginas, 30.497 têm texto, 158 estão sem texto e nenhuma falhou. Todos os 1.062.114 IDs têm uma destinação principal com página e texto preservados. Foram associados 791.812, separados como editoriais 166.281 e encaminhados à revisão 104.021. Há 458 sinais textuais históricos sobrepostos a esses destinos, sem tachados detectados pelo algoritmo. Nenhuma versão foi reconstruída.

O catálogo reúne 1.428 IDs em 1.523 ocorrências. Nos 95 pares, o hash das linhas associadas difere. Não se conclui que sejam versões jurídicas distintas. Houve 99 quebras de intervalo, 166 ocorrências parciais, 1.357 sem confirmação de completude, 91 identidades candidatas e 73 ocorrências sem artigo estruturado. Foram verificados 249.234 nós, inclusive 2.596 textos soltos. Os 25.149 conflitos de identificador-base em 482 ocorrências foram distinguidos por sufixo. Não restaram IDs repetidos na mesma árvore, ciclos, pais ausentes, referências órfãs ou divergências JSON/Markdown. Há 54 ocorrências e 24 nós atravessando fronteiras de lote.

Para futura revisão, priorizar 15.432 fragmentos órfãos, 27.491 sinalizados como suplementares, limites interrompidos, colisões e os 95 pares. Conferir 337 anexos estruturados e 741 linhas associadas com possíveis rótulos de anexo, tabela ou quadro. Os sinais se sobrepõem. Há 61.838 pendências com sinais de layout. Nem todos esses sinais representam tabelas. A cobertura técnica não garante a classificação jurídica.

D.2 levou cerca de 280 s entre criação e última escrita do JSONL, incluindo a interrupção. O manifesto mede apenas a retomada (160,645 s, pico amostrado de 404,62 MiB RSS). Separação final 115,95 s, estruturação 85,48 s e verificação 136,86 s. Saída final com D.2 e relatórios ocupa 2.136.441.288 bytes lógicos. Incluindo a tentativa intermediária, 3.324.283.449 bytes. Não inclui a execução anterior d5-full.

Ambiente local com Python 3.12.16, PyMuPDF 2.2 e psutil 7.2.2. Testes de regressão cobrem retomada da troca do checkpoint, capítulos irmãos, fronteiras reais e substituição de um ID por outro mantendo a contagem. A sondagem inicial via fitz gerou aviso de depreciação. O pipeline usa pymupdf.
