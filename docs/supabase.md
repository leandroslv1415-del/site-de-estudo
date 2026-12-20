# Supabase · Fase E.1

A aplicação tem duas fábricas sob `src/lib/supabase/`. Ambas são exclusivas do servidor nesta fase e validam a configuração no momento de uso.

| Módulo | Credencial | Uso |
| --- | --- | --- |
| `public.ts` | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Consultas com permissões do Data API e sujeitas a RLS |
| `admin.ts` | `SUPABASE_SECRET_KEY` | Rotinas administrativas autorizadas. A chave ignora RLS |

O SDK é `@supabase/supabase-js` 2.120.0, com `server-only` 0.0.1. Os clientes usam a mesma `NEXT_PUBLIC_SUPABASE_URL` e dispensam cookies, persistência, renovação e detecção de sessão. `@supabase/ssr` será avaliado quando houver necessidade de sessão entre requisições. A execução e a build das rotas existentes dispensam a configuração remota.

## Criar e conectar o projeto

1. Entre no [Dashboard do Supabase](https://supabase.com/dashboard), escolha sua organização e selecione **New Project**. Use o plano **Free** para esta etapa, escolha um nome e guarde a senha do PostgreSQL no seu gerenciador de senhas. Se o Dashboard exigir contratação, revise a seleção de organização e plano antes de prosseguir.
2. Escolha a região próxima do futuro servidor Next.js. Para uso no Brasil e sem outra região de hospedagem prevista, **South America (São Paulo)** é uma escolha inicial quando estiver disponível. Mantenha o **Data API** habilitado e a exposição automática de novas tabelas desabilitada, se o assistente mostrar essas opções.
3. Copie a **Project URL** pelo botão **Connect**. Em **Settings → API Keys**, na seção **Publishable and secret API keys**, localize a **publishable key** e revele ou crie a **secret key**. Os prefixos esperados são `sb_publishable_` e `sb_secret_`, respectivamente.
4. Crie `.env.local` na raiz a partir de `.env.example`. Preencha `NEXT_PUBLIC_SUPABASE_URL` com a URL base HTTPS, sem `/rest/v1`. Preencha as outras duas variáveis com a chave correspondente. Edite o arquivo localmente. Mantenha a secret key fora de chat, logs, capturas, commits e variáveis `NEXT_PUBLIC_*`.
5. Execute `pnpm supabase:check` na raiz. O comando aceita valores fornecidos pelo processo ou por `.env.local` e indica o resultado de cada chave.
6. Vincule a CLI ao mesmo projeto e confirme o acesso SQL. O **Project Ref** fica nas configurações do projeto e costuma constar no domínio da URL base. O login da CLI ocorre com a conta do proprietário no navegador. A senha de banco, se solicitada, deve ser digitada no prompt.

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref SEU_PROJECT_REF
pnpm exec supabase db query "select 1 as ok" --remote --read-only
```

O diagnóstico `pnpm supabase:check` usa um GET com `limit=0` para uma relação intencionalmente inexistente. Considera a resposta 404 com código `PGRST205` evidência de que a Data API recebeu a sonda. Distingue configuração ausente ou inválida, 401/403, indisponibilidade, falha de transporte e respostas inesperadas. Apenas um `ok = 1` no comando SQL comprova a execução de uma consulta PostgreSQL via projeto vinculado. Isso ainda deixa a validação dos privilégios e do RLS das futuras tabelas para a modelagem.

## CLI, migrations e geração de tipos

A CLI 3.6.0 está fixada como dependência de desenvolvimento. `supabase/config.jsonc` pode ser verificado com `pnpm exec supabase config validate`. A configuração local prevê grants explícitos para exposição à API e seed desabilitado. O estado do vínculo é ignorado pelo Git. A E.1 usa a infraestrutura da CLI sem subir a stack local.

Quando houver SQL revisado, use estes comandos para criar a migration, verificar o histórico e conferir a aplicação ao remoto vinculado.

```bash
pnpm exec supabase migration new nome_da_alteracao
pnpm exec supabase migration list --remote
pnpm exec supabase db push --remote --dry-run --skip-vault
pnpm exec supabase db push --remote --skip-vault
```

Preencha e revise o SQL antes da simulação. Confira o ref do projeto-alvo antes de aplicar.

Gere os tipos de um esquema PostgreSQL real após vincular e aplicar as migrations correspondentes. O destino é `src/types/database.generated.ts`. Exemplo em PowerShell com gravação condicionada ao sucesso do comando.

```powershell
$types = pnpm exec supabase gen types --lang typescript --schema public --remote
if ($LASTEXITCODE -ne 0 -or -not ($types -match '^export type Database')) {
    throw "Falha ao gerar os tipos do esquema remoto."
}
New-Item -ItemType Directory -Force -Path src/types | Out-Null
$types | Set-Content -LiteralPath src/types/database.generated.ts -Encoding utf8
```

Revise o arquivo gerado e use o tipo `Database` nos clientes após a introdução do esquema. A E.1 deixa o diretório de migrations preparado e os tipos à espera do banco real.

## Privilégios e RLS

- Mantenha operações comuns sob a credencial publicável. Autorize cada operação administrativa no servidor e mantenha a chave sob controle restrito.
- Conceda acesso explícito somente aos papéis e às operações necessários. Habilite RLS nas tabelas expostas pela API e defina políticas restritivas. Preserve como padrão a ausência de escrita pública.
- Separe futuramente os dados pessoais por titular com políticas de linha e testes entre usuários distintos. Antes de expor qualquer tabela, valide leituras e escritas com os papéis de acesso reais.
- Mantenha credenciais fora de logs, respostas HTTP e artefatos de frontend. Valide a URL do projeto antes de usar as credenciais.

## Estado atual

A configuração local está preparada. A criação do remoto, o preenchimento de credenciais locais, o vínculo, a sonda HTTP real e a consulta SQL aguardam o proprietário da conta. Os testes de diagnóstico realizados no repositório usam respostas simuladas.

Referências oficiais

- [Chaves](https://supabase.com/docs/guides/getting-started/api-keys) e [Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [Desenvolvimento local](https://supabase.com/docs/guides/local-development), [fluxo da CLI](https://supabase.com/docs/guides/local-development/cli-workflows) e [consulta SQL](https://supabase.com/docs/reference/cli/supabase-db-query)
- [Geração de tipos](https://supabase.com/docs/guides/api/rest/generating-types) e [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Regiões](https://supabase.com/docs/guides/platform/regions), [planos](https://supabase.com/docs/guides/platform/billing-on-supabase) e [grants do Data API](https://supabase.com/docs/guides/api/securing-your-api)
- [Acesso ao OpenAPI](https://supabase.com/changelog/42949-breaking-change-removing-access-to-openapi-spec-via-the-anon-key) e [códigos de erro do PostgREST](https://docs.postgrest.org/en/v16/references/errors.html)
