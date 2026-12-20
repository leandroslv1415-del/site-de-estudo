# Roadmap do projeto

Este roadmap é inicial e pode mudar conforme o projeto evoluir. Ele não autoriza a implementação automática da fase seguinte.

| Fase | Nome | Estado |
| --- | --- | --- |
| A | Inicialização e fundação do projeto | Concluída nesta entrega, após as validações registradas no worklog |
| B | Design System | Laboratório implementado, em revisão |
| C | App Shell e navegação | Implementada, em revisão visual |
| D | Extração e organização do acervo legislativo | D.6/D.7 concluída |
| E | Infraestrutura Supabase e importação | Concluída (E.1, E.2 e E.3 integral validadas) |
| F | Integração com fontes oficiais | Concluída (diagnóstico, arquitetura e PoC Senado) |
| G | Validação e atualização inicial do acervo | Etapa 2 concluída (`1.265/1.428` normas com metadados oficiais vinculados) |
| H | Sincronização automática e histórico legislativo | Pendente |
| I | Interface funcional do Vade Mecum | Concluída (Fases 1–5 — reorganização didática encerrada e validada) |
| J | Autenticação e usuários | Concluída (Fase 1 do Estudo Ativo — Supabase Auth SSR + `/entrar` + `/auth/callback`) |
| K | Grifos, anotações e favoritos | Schema pessoal + RLS aplicados no remoto; aguardando UI no Reader e `/anotacoes` (Fases 2–4) |
| L | Página de visão geral | Pendente |
| M | Biblioteca inteligente | Pendente |
| N | Inteligência artificial | Pendente |

## Fase A — Inicialização e fundação do projeto

Base técnica: aplicativo Next.js, documentação obrigatória, página temporária e testes iniciais.

## Fase B — Design System

Identidade visual, paleta, tipografia e componentes reutilizáveis. As decisões visuais definitivas começam nesta fase.

## Fase C — App Shell e navegação

Estrutura persistente de navegação da aplicação.

## Fase D — Extração e organização do acervo legislativo

- D.1 — Diagnóstico técnico do PDF (aprovada para continuidade)
- D.2 — Desenvolvimento do extrator (aprovada para continuidade)
- D.2.1 — Revisão do extrator (aprovada para continuidade)
- D.3 — Identificação e separação das normas (aprovada para continuidade)
- D.4 — Estruturação dos dispositivos legais (aprovada para continuidade)
- D.5 — Extração integral do acervo (executada com pendências de classificação e completude)
- D.6/D.7 — [Consolidação técnica e arquivamento do PDF fora do projeto](legal-acervo/consolidation.md) (concluída)

A revisão de 13/12/2026 prioriza o acervo. A visão geral definitiva antes prevista para D passa a L. As antigas propostas de estrutura de módulos e auditoria do frontend não foram executadas como fases independentes. A validação jurídica está prevista para a Fase G.

## Fase E — Infraestrutura Supabase e importação

- E.1 — [Configuração e conexão com Supabase](supabase.md) (parcialmente concluída, aguardando criação, vínculo e validação real do projeto remoto).
- E.2 e etapas seguintes — Pendentes de autorização.
