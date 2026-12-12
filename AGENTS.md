# Instruções para agentes

Este arquivo reúne instruções permanentes para agentes que alterarem este repositório. Ele complementa a documentação em `docs/` e não autoriza, por si só, a implementação de fases futuras.

## Contexto

O projeto é uma plataforma pessoal e experimental de estudos e gestão do conhecimento. O Direito é a primeira área atendida. O núcleo do sistema não deve ser exclusivamente jurídico: disciplinas, documentos, anotações, questões e revisões, quando existirem, devem permanecer conceitualmente independentes da área estudada.

Não há finalidade comercial neste momento. O uso inicial é do próprio desenvolvedor e, eventualmente, de um pequeno grupo de amigos.

## Escopo

- Respeite o escopo da fase autorizada. Não antecipe funcionalidades de fases posteriores.
- Não avance para a fase seguinte sem autorização expressa.
- Não implemente banco de dados, autenticação, integrações externas, inteligência artificial, módulos de estudo ou interface definitiva enquanto essas entregas não forem o objeto da fase autorizada.
- Diferencie decisões já adotadas, registradas em `docs/decisions.md`, de propostas ainda em discussão. Não trate proposta como funcionalidade implementada.

## Antes de alterar

- Inspecione o código, a documentação e o estado do Git antes de modificar arquivos.
- Preserve funcionalidades e configurações existentes que não precisem mudar.
- Não faça alterações não relacionadas à tarefa solicitada.
- Não sobrescreva arquivos de forma indiscriminada. Se houver conflito estrutural que impeça uma mudança segura, descreva o problema antes de qualquer alteração destrutiva.
- Prefira a solução simples e sustentável que o código atual já permitir. Não crie camadas, serviços ou abstrações sem necessidade concreta da fase.

## Implementação

- Use inglês para identificadores técnicos, nomes de arquivos, componentes, funções, variáveis e tipos.
- Use português brasileiro para textos exibidos ao usuário e para a documentação do projeto.
- Importe código interno com o alias `@/`, apontando para `src/`.
- Mantenha TypeScript em modo strict. Não use `any`, supressões de tipo ou desativação de regras do ESLint para ocultar um problema.
- Não instale dependências desnecessárias. Mantenha apenas o pnpm e o `pnpm-lock.yaml`.
- Não use `--force` nem `--legacy-peer-deps` para contornar conflitos de resolução.
- Não grave credenciais, segredos ou informações sensíveis no repositório.

## Validação e transparência

- Toda implementação relevante deve ser validada tecnicamente antes de ser apresentada como concluída.
- Não oculte erros ou falhas. Não remova testes, não enfraqueça a configuração e não suprima diagnósticos para obter um resultado aparentemente limpo.
- Se o ambiente impedir um comando, informe o comando e o motivo.
- Atualize a documentação pertinente quando a mudança alterar arquitetura, decisões, comandos ou o estado do projeto. Registre o que foi efetivamente feito em `docs/worklog.md`.

## Git e publicação

- Não crie commits sem autorização expressa.
- Não publique o projeto, não abra pull requests e não faça push sem autorização expressa.

## Relatório

Ao final de cada implementação, apresente um relatório com o diagnóstico, as mudanças, as versões efetivamente instaladas, a estrutura afetada, as validações executadas, as decisões tomadas, as pendências e o estado do Git.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
