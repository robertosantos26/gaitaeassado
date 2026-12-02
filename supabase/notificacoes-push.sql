-- Inscrições dos dispositivos autorizados a receber avisos de novas reservas.
create table if not exists public.gestao_push_subscriptions (
  endpoint text primary key,
  subscription jsonb not null,
  criado_em timestamptz not null default now()
);

alter table public.gestao_push_subscriptions enable row level security;

