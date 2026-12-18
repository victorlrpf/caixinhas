# Caixinha

App web para guardar dinheiro em grupo: cada caixinha tem uma meta em reais, cada pessoa registra
os depósitos que fez (valor, banco e dia) e todo mundo acompanha quanto já foi guardado e quanto falta.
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
