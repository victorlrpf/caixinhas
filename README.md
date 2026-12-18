# Caixinha

App web para guardar dinheiro em grupo: cada caixinha tem uma meta em reais, cada pessoa registra
os depósitos que fez (valor, banco e dia) e todo mundo acompanha quanto já foi guardado e quanto falta.
Retiradas também são registradas (valor, banco, dia e motivo opcional) e descontam na hora do total e
do saldo da pessoa; cada um só tira até o próprio saldo.
O app não movimenta dinheiro, só registra e mostra.

## Stack

- React 18, Vite, TypeScript, React Router, TanStack Query, React Hook Form e Zod
- Tailwind CSS
- Supabase (Auth, Postgres com RLS, Storage para fotos de perfil)
- Vercel (deploy a cada push na `main`)

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave pública do Supabase
npm run dev
```

## Banco de dados

As migrations ficam em `supabase/migrations`, na ordem em que foram aplicadas no projeto do Supabase.
Todas as regras de acesso estão no banco (RLS e funções), então o futuro app em React Native pode usar
o mesmo backend sem mudanças.

## Lembretes de depósito

- Cada caixinha pode ter um dia do mês (`groups.reminder_day`). A partir desse dia, quem ainda não
  depositou no mês vê um aviso no app (view `my_deposit_reminders`).
- Quem liga as notificações no Perfil recebe uma notificação no aparelho (Web Push do app instalado;
  no iPhone só funciona com o app na tela de início).
- Envio: todo dia às 9h de Brasília o `pg_cron` chama a Edge Function `lembretes-deposito`
  (`supabase/functions`), que manda uma notificação por caixinha por mês (`reminder_deliveries`).
- As chaves VAPID e o segredo do agendamento ficam no Vault do Supabase; a função gera as chaves na
  primeira vez (modo `setup`). Nada disso fica no repositório.
- Para publicar a função de novo: deploy com `verify_jwt = false` (ela confere o segredo ou o login).

## Estrutura

```
src/
  components/   peças de interface reutilizáveis
  pages/        uma pasta/arquivo por tela
  hooks/        hooks de dados (TanStack Query)
  lib/
    api/        acesso ao Supabase, sem React (reaproveitável no React Native)
    supabase.ts cliente do Supabase
    format.ts   reais e datas em pt-BR
supabase/
  migrations/   SQL versionado
```

## Testes

```bash
npm test               # roda todos os testes uma vez
npm run test:watch     # roda de novo a cada mudança
npm run test:coverage  # mostra quanto do código os testes cobrem
```

Os testes usam Vitest e Testing Library e nunca falam com o Supabase de verdade: o cliente é
simulado em `src/test/supabaseMock.ts`. Cobrem os cálculos (saldo, quanto falta por mês,
depósitos e retiradas juntos), as regras dos formulários, a formatação de reais e datas, as
consultas à API e as telas principais. O GitHub Actions roda lint, testes e build a cada push.

## Publicação

- Vercel: projeto `caixinhas`, ligado a este repositório, no ar em https://caixinhas-azure.vercel.app.
  Cada push na `main` publica em produção.
- Variáveis de ambiente na Vercel: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave pública).
  A service role key do Supabase nunca vai para a Vercel nem para o navegador.
- Supabase Auth, em Authentication > URL Configuration:
  - Site URL: `https://caixinhas-azure.vercel.app`
  - Redirect URLs: `https://caixinhas-azure.vercel.app/**` e `http://localhost:5173/**`

Sem essas URLs, os links de confirmação de cadastro e de nova senha que chegam por e-mail
apontam para `localhost`.

O envio de e-mail padrão do Supabase só entrega para membros da organização e tem limite por hora.
Para outras pessoas conseguirem se cadastrar, desligue "Confirm email" em Authentication > Providers > Email
ou configure um SMTP próprio em Authentication > Emails.
