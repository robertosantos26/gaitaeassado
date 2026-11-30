-- Fase 4: comandas de bebidas. Execute uma vez no SQL Editor do Supabase.
create sequence if not exists public.comandas_numero_seq start 1001;

create table if not exists public.mesas (
  numero smallint primary key check (numero > 0),
  nome text not null,
  ativa boolean not null default true
);

insert into public.mesas (numero, nome)
select n, 'Mesa ' || n from generate_series(1, 20) as n
on conflict (numero) do nothing;

create table if not exists public.produtos_bebidas (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  categoria text not null,
  preco_centavos integer not null default 0 check (preco_centavos >= 0),
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

insert into public.produtos_bebidas (nome, categoria, ordem) values
  ('Água sem gás', 'Sem álcool', 10), ('Água com gás', 'Sem álcool', 20),
  ('Coca-Cola', 'Sem álcool', 30), ('Guaraná', 'Sem álcool', 40),
  ('Sprite', 'Sem álcool', 50), ('Água tônica', 'Sem álcool', 60),
  ('Suco natural de laranja', 'Sem álcool', 70), ('Suco natural de uva', 'Sem álcool', 80),
  ('Vinho Cabernet Sauvignon', 'Vinhos', 110), ('Vinho Merlot', 'Vinhos', 120),
  ('Bah Guria', 'Drinks', 210), ('Caipirinha de vodka', 'Drinks', 220),
  ('Caipirinha de cachaça', 'Drinks', 230)
on conflict (nome) do nothing;

create table if not exists public.produto_adicionais (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos_bebidas(id),
  nome text not null,
  preco_centavos integer not null default 0 check (preco_centavos >= 0),
  max_por_bebida smallint not null default 3 check (max_por_bebida between 1 and 10),
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  unique (produto_id, nome)
);

create table if not exists public.comandas (
  id uuid primary key default gen_random_uuid(),
  numero bigint not null unique default nextval('public.comandas_numero_seq'),
  mesa_numero smallint not null references public.mesas(numero),
  adultos smallint not null check (adultos >= 0),
  criancas smallint not null check (criancas >= 0),
  status text not null default 'aberta' check (status in ('aberta', 'paga', 'cancelada')),
  criada_em timestamptz not null default now(),
  paga_em timestamptz,
  check (adultos + criancas > 0)
);

create table if not exists public.comanda_lotes (
  id uuid primary key,
  comanda_id uuid not null references public.comandas(id),
  criado_em timestamptz not null default now()
);

create table if not exists public.comanda_itens (
  id uuid primary key default gen_random_uuid(),
  lote_id uuid not null references public.comanda_lotes(id),
  produto_id uuid not null references public.produtos_bebidas(id),
  nome_produto text not null,
  preco_unit_centavos integer not null check (preco_unit_centavos > 0),
  adicionais jsonb not null default '[]'::jsonb,
  preco_adicionais_centavos integer not null default 0 check (preco_adicionais_centavos >= 0),
  quantidade smallint not null check (quantidade between 1 and 50),
  status text not null default 'ativo' check (status in ('ativo', 'cancelado')),
  cancelado_em timestamptz,
  motivo_cancelamento text,
  criado_em timestamptz not null default now()
);

alter table public.comanda_itens add column if not exists adicionais jsonb not null default '[]'::jsonb;
alter table public.comanda_itens add column if not exists preco_adicionais_centavos integer not null default 0 check (preco_adicionais_centavos >= 0);

create index if not exists comandas_status_mesa_idx on public.comandas(status, mesa_numero, criada_em desc);
create index if not exists produto_adicionais_produto_idx on public.produto_adicionais(produto_id, ativo, ordem);
create index if not exists comanda_itens_comanda_idx on public.comanda_itens(lote_id, status);

alter table public.mesas enable row level security;
alter table public.produtos_bebidas enable row level security;
alter table public.produto_adicionais enable row level security;
alter table public.comandas enable row level security;
alter table public.comanda_lotes enable row level security;
alter table public.comanda_itens enable row level security;
revoke all on public.mesas, public.produtos_bebidas, public.produto_adicionais, public.comandas, public.comanda_lotes, public.comanda_itens from anon, authenticated;
grant all on public.mesas, public.produtos_bebidas, public.produto_adicionais, public.comandas, public.comanda_lotes, public.comanda_itens to service_role;
grant usage, select on sequence public.comandas_numero_seq to service_role;

create or replace function public.abrir_comanda(p_mesa smallint, p_adultos smallint, p_criancas smallint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare nova public.comandas;
begin
  if p_adultos < 0 or p_criancas < 0 or p_adultos + p_criancas < 1 or p_adultos + p_criancas > 30 then
    raise exception 'Informe de 1 a 30 pessoas.' using errcode = '22023';
  end if;
  perform 1 from public.mesas where numero = p_mesa and ativa for share;
  if not found then raise exception 'Mesa indisponível.' using errcode = '22023'; end if;
  insert into public.comandas (mesa_numero, adultos, criancas)
  values (p_mesa, p_adultos, p_criancas) returning * into nova;
  return jsonb_build_object('id', nova.id, 'numero', nova.numero, 'mesa_numero', nova.mesa_numero,
    'adultos', nova.adultos, 'criancas', nova.criancas, 'status', nova.status, 'criada_em', nova.criada_em);
end;
$$;

create or replace function public.adicionar_itens_comanda(p_comanda uuid, p_lote uuid, p_itens jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare linha jsonb; opcao jsonb; produto public.produtos_bebidas; adicional public.produto_adicionais;
  quantidade integer; quantidade_adicional integer; total_adicionais integer; snapshot_adicionais jsonb; lote_existente public.comanda_lotes;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'Carrinho inválido.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_itens) not between 1 and 30 then
    raise exception 'Carrinho inválido.' using errcode = '22023';
  end if;
  perform 1 from public.comandas where id = p_comanda and status = 'aberta' for update;
  if not found then raise exception 'Comanda fechada ou inexistente.' using errcode = '22023'; end if;
  select * into lote_existente from public.comanda_lotes where id = p_lote;
  if found then
    if lote_existente.comanda_id <> p_comanda then raise exception 'Chave de pedido já utilizada.' using errcode = '22023'; end if;
    return jsonb_build_object('ok', true, 'repetido', true);
  end if;

  insert into public.comanda_lotes (id, comanda_id) values (p_lote, p_comanda);
  for linha in select value from jsonb_array_elements(p_itens) loop
    quantidade := (linha->>'quantidade')::integer;
    if quantidade < 1 or quantidade > 50 then raise exception 'Quantidade inválida.' using errcode = '22023'; end if;
    select * into produto from public.produtos_bebidas where id = (linha->>'produto_id')::uuid and ativo for share;
    if not found or produto.preco_centavos < 1 then raise exception 'Produto indisponível ou sem preço.' using errcode = '22023'; end if;
    if linha->'adicionais' is not null and jsonb_typeof(linha->'adicionais') <> 'array' then
      raise exception 'Adicionais inválidos.' using errcode = '22023';
    end if;
    if jsonb_array_length(coalesce(linha->'adicionais', '[]'::jsonb)) > 20 then
      raise exception 'Adicionais inválidos.' using errcode = '22023';
    end if;
    total_adicionais := 0; snapshot_adicionais := '[]'::jsonb;
    for opcao in select value from jsonb_array_elements(coalesce(linha->'adicionais', '[]'::jsonb)) loop
      quantidade_adicional := (opcao->>'quantidade')::integer;
      select * into adicional from public.produto_adicionais
        where id = (opcao->>'adicional_id')::uuid and produto_id = produto.id and ativo for share;
      if not found or quantidade_adicional < 1 or quantidade_adicional > adicional.max_por_bebida then
        raise exception 'Adicional indisponível ou quantidade acima do limite.' using errcode = '22023';
      end if;
      total_adicionais := total_adicionais + adicional.preco_centavos * quantidade_adicional;
      snapshot_adicionais := snapshot_adicionais || jsonb_build_array(jsonb_build_object(
        'nome', adicional.nome, 'preco_centavos', adicional.preco_centavos, 'quantidade', quantidade_adicional));
    end loop;
    insert into public.comanda_itens (lote_id, produto_id, nome_produto, preco_unit_centavos,
      adicionais, preco_adicionais_centavos, quantidade)
    values (p_lote, produto.id, produto.nome, produto.preco_centavos, snapshot_adicionais, total_adicionais, quantidade);
  end loop;
  return jsonb_build_object('ok', true, 'repetido', false);
end;
$$;

create or replace function public.pagar_comanda(p_comanda uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.comandas set status = 'paga', paga_em = now()
    where id = p_comanda and status = 'aberta'
      and exists (select 1 from public.comanda_lotes l join public.comanda_itens i on i.lote_id = l.id
        where l.comanda_id = p_comanda and i.status = 'ativo');
  return found;
end;
$$;

create or replace function public.cancelar_item_comanda(p_item uuid, p_motivo text)
returns boolean language plpgsql security definer set search_path = public as $$
declare comanda uuid;
begin
  select l.comanda_id into comanda from public.comanda_itens i
    join public.comanda_lotes l on l.id = i.lote_id where i.id = p_item;
  if comanda is null then return false; end if;
  perform 1 from public.comandas where id = comanda and status = 'aberta' for update;
  if not found then return false; end if;
  update public.comanda_itens set status = 'cancelado', motivo_cancelamento = left(trim(p_motivo), 180), cancelado_em = now()
    where id = p_item and status = 'ativo';
  return found;
end;
$$;

revoke all on function public.abrir_comanda(smallint, smallint, smallint) from public, anon, authenticated;
revoke all on function public.adicionar_itens_comanda(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.pagar_comanda(uuid) from public, anon, authenticated;
revoke all on function public.cancelar_item_comanda(uuid, text) from public, anon, authenticated;
grant execute on function public.abrir_comanda(smallint, smallint, smallint) to service_role;
grant execute on function public.adicionar_itens_comanda(uuid, uuid, jsonb) to service_role;
grant execute on function public.pagar_comanda(uuid) to service_role;
grant execute on function public.cancelar_item_comanda(uuid, text) to service_role;

