# Estratégia proposta após D.1

## Reproduzir o diagnóstico

Executar na raiz com Python 3.12.16. Neste computador o executável inicial está em `$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe`. O ambiente local já foi preparado. Para um ambiente novo, criar com `python -m venv .venv` e instalar apenas `pymupdf==2.2 psutil==7.2.2` via pip desse ambiente. O pacote PyMuPDF 2.2 instalado trouxe dependências transitivas de layout, inclusive ONNX Runtime. Os scripts não executam inferência ou OCR.

```powershell
.venv/Scripts/python.exe scripts/legal-extraction/inspect_pdf.py
.venv/Scripts/python.exe scripts/legal-extraction/sample_extraction.py
```

O hash fixa a entrada. Os resultados locais são sobrescritos em `data/legal-extraction/`. O primeiro script mede e registra métricas, não guarda o corpo do livro. O segundo usa janelas manuais, confere contagens e compara o texto com as caixas originais. Ambos devem ser usados somente na edição examinada. Para conferir visualmente, Poppler 26.11.0 com pdfinfo e pdftoppm -f N -l N -singlefile -scale-to 730 -png. PDFium via pypdfium2 5.13.0 forneceu o segundo motor. pdfplumber 0.11.9 e pypdf 6.21.4 estavam disponíveis, dispensados no ensaio. Preferiu-se MuPDF pelo acesso a posição, estilos e vetores na mesma página.

Metadados locais indicam PyMuPDF sob AGPL 3.0 ou licença comercial Artifex e psutil BSD-3-Clause. Ferramentas locais separadas do frontend. Antes de redistribuir ou disponibilizar processamento em rede, revisar licenças das versões e dependências, incluindo Poppler e avisos de terceiros do PDFium. Avaliar pdfplumber/pdfminer caso seja necessária outra base. A licença do motor não concede direitos sobre a edição.

## Etapas propostas, ainda não implementadas

1. D.2 deve abrir a fonte por caminho e processar sequencialmente lotes iniciais de 50–100 páginas. Guardar blocos, linhas e spans com texto bruto, caixa, estilo, ordem original e ordem visual proposta, imagens relevantes, links, indícios gráficos e motivos de incerteza. Registrar texto ilegível, vazio, editorial, normativo candidato, falha de decodificação e pendência separadamente. Preservar bytes de origem até a autorização de remoção. Nunca completar conteúdo.
2. Registrar SHA-256, versão do extrator, configuração, ambiente, páginas, tempos, erros e checksum por lote. Escrever JSON Lines UTF-8 em arquivo temporário no mesmo volume, sincronizar, validar e renomear atomicamente. Só então atualizar o manifesto. Chave idempotente por origem, versão, página e posição. Na retomada confirmar hashes, ignorar lotes já válidos e reprocessar falhas com vizinhança. Limitar cache e fechar páginas. Paralelizar apenas após comparar ganho, memória e ordem com a referência sequencial.
3. D.3 deve combinar marcadores, evidência tipográfica, ementa, autoridade, fórmulas de abertura e fecho e sequência de dispositivos. Procurar antes e depois do destino. Permitir duas normas na mesma página e notas remotas. Classificar em vez de apagar. D.4 deve reconhecer hierarquia com pilha persistente entre páginas, anexos com escopo próprio e artigos com sufixos. Manter texto original separado de normalização reversível e guardar ligações entre fragmentos.
4. Identidade proposta por jurisdição, órgão quando necessário, espécie, número composto preservado e ano. Exemplo candidato `br-federal-decreto-lei-4657-1942`. Sem número, exigir data, autoridade e discriminador estável confirmado. Sem evidência suficiente usar chave provisória de ocorrência, sem consolidar normas. Anexo usa vínculo à norma e identificador interno. Separar norma, publicação, versão e ocorrência. Conferir duplicatas pelo conjunto de metadados e hashes de texto, sem fundir automaticamente.
5. Catálogo JSON futuro com id, espécie, número literal e comparável, ano, data, autoridade, jurisdição, título, nome popular, ementa, início e fim (página, caixa e posição), contagens por nível, anexos, redações, problemas, estado de extração, origem e identificadores oficiais. Desconhecidos em null, distinguindo ausência comprovada. Cada norma pode ter metadata.json e dispositivos.json como intercâmbio e texto.md derivado para conferência. JSONL fica como intermediário por lote. Histórico guarda trecho, evidência gráfica, modificador, vigência e efeitos em campos distintos, com referência e confiança. Todo registro inicia sem validação oficial.
6. D.5–D.6 devem reconciliar páginas e fragmentos, conferir lacunas, sobreposições, descontinuidades, citações indevidamente promovidas, possíveis duplicatas e divergências entre motores. Revisar integralmente limites ambíguos, tabelas, notas, rasuras e exceções, além de amostras estratificadas independentes. Testes prioritários nas páginas 145–146, 649, 653–658, 666–667, 2800, 9626–9627, 10000 e 26100. Exigir caso positivo real antes de confiar em tachados.
7. D.7 somente após auditoria, cópia de segurança autorizada do acervo estruturado, reprodução sem o PDF e autorização expressa para remover o original. Não depender das imagens de página para apresentar o conteúdo. Conferência e integração oficial permanecem fases posteriores.

## Extrator implementado na D.2 / D.2.1 (`d2.v1`)

- **Script:** `scripts/legal-extraction/extractor.py` (versão `0.2.0-d2`, esquema `d2.v1`), acompanhado de `scripts/legal-extraction/test_extractor.py`.
- **Dependências Python (`.venv`):** `pymupdf==2.2` (bindings PyMuPDF para MuPDF, licença AGPL 3.0 ou comercial Artifex) e `psutil==7.2.2` (BSD-3-Clause). Instalação reproduzível: `python -m venv .venv` e `.venv/Scripts/pip.exe install pymupdf==2.2 psutil==7.2.2`.
- **Comandos principais:**
  - Testes: `.venv/Scripts/python.exe -m unittest discover -s scripts/legal-extraction -v`
  - Extração por intervalo explícito: `.venv/Scripts/python.exe scripts/legal-extraction/extractor.py --pages "145-146,649,653-658" --batch-size 50`
  - Retomada: acrescentar `--resume`
- **Checkpoints e recuperação:** `checkpoint.json` grava páginas concluídas, `source_sha256`, `extractor_version` e `schema_version`. Na retomada, `_recover_jsonl` valida `records.jsonl` linha a linha, trunca eventual escrita parcial no final do arquivo e deduplica por `id` antes de anexar novos lotes. Checkpoints com `source_sha256`, `extractor_version` ou `schema_version` incompatíveis são rejeitados.

## Separador de normas implementado na D.3 (`d3.v1`)

- **Script:** `scripts/legal-extraction/separator.py` (versão `0.3.0-d3`, esquema `d3.v1`), acompanhado de `scripts/legal-extraction/test_separator.py`.
- **Entrada:** `records.jsonl` (`d2.v1`), sem dependência do PDF.
- **Execução:** `.venv/Scripts/python.exe scripts/legal-extraction/separator.py --input data/legal-extraction/d2-runs/priority-sample/records.jsonl --out-dir data/legal-extraction/d3-runs/priority-sample`
- **Saídas:** `catalogo.json`, `manifest.json`, `normas/<norm_id>/{metadata.json,fragments.jsonl,texto.md}` e `auditoria/{editorial.jsonl,fragmentos-pendentes.jsonl,inconsistencias.jsonl}`, garantindo rastreabilidade integral (`associated + editorial + pending == total_input_records`).

## Estruturador hierárquico implementado na D.4 (`d4.v1`)

- **Script:** `scripts/legal-extraction/structurer.py` (versão `0.4.0-d4`, esquema `d4.v1`), acompanhado de `scripts/legal-extraction/test_structurer.py`.
- **Entrada:** `catalogo.json` e `normas/*/fragments.jsonl` (`d3.v1`), sem acesso ao PDF.
- **Execução:** `.venv/Scripts/python.exe scripts/legal-extraction/structurer.py --d3-dir data/legal-extraction/d3-runs/continuous-lindb-9830`
- **Saídas:** `normas/<norm_id>/dispositivos.json` (representação canônica com `id`, `type`, `label`, `parent_id`, `order`, `text`, `source_legal_state`, `validation_status`, `source_fragments`, `history`, `transformations`, `ambiguities`) e `texto.md` derivado diretamente do JSON estruturado.

## Consolida??o D.6/D.7

A autoriza??o posterior unificou as duas fases finais e concentrou a valida??o jur?dica na Fase G. Consulte a [consolida??o t?cnica](consolidation.md) para o formato consolidado, o arquivamento da fonte e a execu??o dos testes independentes.
