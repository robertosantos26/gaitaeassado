-- Execute uma vez no SQL Editor do Supabase para ativar a capacidade por mesa.
alter table public.mesas add column if not exists lugares smallint not null default 4;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'mesas_lugares_check' and conrelid = 'public.mesas'::regclass) then
    alter table public.mesas add constraint mesas_lugares_check check (lugares between 1 and 30);
  end if;
end $$;

