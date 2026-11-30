# Gaita e Assado — Fase 1: Landing page + Reservas

Next.js 14 (App Router) + Supabase + Vercel.

## Rodar no seu computador

```bash
npm install
cp .env.example .env.local   # preencha as variáveis
npm run dev                  # http://localhost:3000
```

## O que editar antes de publicar

- `lib/site.ts`: endereço, horários, Instagram, limite de pessoas por reserva.
- `app/page.tsx`: textos da história (ajuste com a história real da casa).
- `.env.local`: variáveis (veja `.env.example`).

## Como funcionam as vagas

A capacidade padrão é 200 por dia (`supabase/schema.sql`). O banco soma adultos + crianças das
reservas confirmadas e só aceita uma nova se couber. A checagem acontece dentro do banco,
com trava, então duas pessoas não passam do limite ao mesmo tempo. Para mudar a capacidade ou
fechar um dia, veja o exemplo no fim do `schema.sql`.

Hoje criança de qualquer idade ocupa vaga. Para isentar crianças pequenas, altere o cálculo
`adultos + criancas` nas duas funções SQL.

## Fase 2: Gestão (`/gestao`)

Painel do dono: reservas do dia, vagas, capacidade por data, abrir/fechar reservas,
marcar chegada/cancelamento e código de 4 dígitos dos garçons (usado na Fase 3).

Variáveis novas: `GESTAO_USUARIO`, `GESTAO_SENHA`, `GESTAO_SEGREDO` (veja `.env.example`).
Nenhuma mudança no banco: usa as tabelas da Fase 1.

## Fase 3: Garçons (`/garcom`)

O garçom entra com o código de 4 dígitos gerado pela gestão para o dia. A tela mostra somente
reservas confirmadas e chegadas de hoje, com nome, código, telefone, quantidade de pessoas e
observações. O botão “Marcar chegada” atualiza a reserva para `compareceu`. O acesso expira
em 12 horas e deixa de valer quando muda o dia. Nenhuma alteração no banco é necessária.

