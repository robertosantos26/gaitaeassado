-- Liberacao controlada de datas de feriado ou abertura excepcional.
-- Sabados e domingos seguem a regra normal; dias uteis exigem este sinalizador.
alter table public.configuracao_dia
  add column if not exists abertura_especial boolean not null default false;
