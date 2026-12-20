# Modelagem do banco legislativo — Fase E.2

Modelagem inicial para PostgreSQL/Supabase, definida na migration [20261219173000_create_legal_acervo_schema.sql](../supabase/migrations/20261219173000_create_legal_acervo_schema.sql).

## Diagrama de entidades

```mermaid
erDiagram
    legal_norms ||--o{ legal_norm_occurrences : "possui"
    legal_norm_occurrences ||--o{ legal_devices : "contém"
    legal_devices ||--o{ legal_devices : "parent_id"
    legal_devices ||--o{ legal_device_versions : "versiona"
    ingestion_runs ||--o{ legal_audit_items : "registra"
    legal_norm_occurrences ||--o{ legal_audit_items : "audita"
    legal_devices ||--o{ legal_audit_items : "audita"
```

## Decisões de modelagem

- **Identidade normativa vs. ocorrência:** `legal_norms` representa a identidade jurídica estável; `legal_norm_occurrences` preserva todas as `1.523` ocorrências extraídas do PDF (inclusive os `95` grupos divergentes, sem fusão automática).
- **Chave técnica de dispositivos:** `legal_devices` usa `UNIQUE (occurrence_id, source_device_id)` como chave técnica provisória, mantendo `official_device_id` para mapeamento futuro.
- **Versionamento não destrutivo:** `legal_device_versions` separa `source_unverified`, `official_current`, `official_previous` e `official_future`, distinguindo `publication_date`, `effectiveness_date` e `effects_date`.
- **Segurança (RLS):** RLS habilitado nas 7 tabelas. Leitura pública (`SELECT`) liberada apenas para catálogo/dispositivos/fontes; `ingestion_runs` e `legal_audit_items` restritas ao `service_role`.

## Estimativa de armazenamento (Plano Free — 500 MB)

Medição determinística sobre `data/acervo-legislativo/` (`1.523` ocorrências, `249.234` dispositivos, sem duplicar JSON bruto ou Markdown):

| Componente | Tamanho estimado |
| --- | ---: |
| Texto bruto UTF-8 (`249.234` dispositivos) | 45,87 MB |
| Heap PostgreSQL (texto + ~220 B/linha) | 98,17 MB |
| Índices B-tree (~45% do heap) | 44,17 MB |
| Tabelas de normas, ocorrências e auditoria | ~5,00 MB |
| **Total estimado** | **~147,34 MB** |

Cabe com folga no limite de **500 MB** do plano Free (~29,5% do limite).
