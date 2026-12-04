-- Fase 5: número do cartão físico + nome do garçom em cada comanda e lançamento.
-- Execute uma vez no SQL Editor do Supabase (depois de comandas.sql). Pode rodar de novo sem problema.

-- 1) O número da comanda passa a ser o número do cartão entregue ao cliente.
--    Como o cartão é devolvido e reutilizado, o número só precisa ser único entre comandas ABERTAS.
alter table public.comandas drop constraint if exists comandas_numero_key;
alter table public.comandas alter column numero drop default;
create unique index if not exists comandas_numero_aberta_uidx on public.comandas (numero) where status = 'aberta';
create index if not exists comandas_numero_idx on public.comandas (numero);

-- 2) Quem abriu a comanda e quem lançou cada pedido (lote). Registros antigos ficam sem nome.
alter table public.comandas add column if not exists garcom text;
alter table public.comanda_lotes add column if not exists garcom text;

-- 3) Funções novas (as antigas saem para não haver duas versões com o mesmo nome).
drop function if exists public.abrir_comanda(smallint, smallint, smallint);
drop function if exists public.adicionar_itens_comanda(uuid, uuid, jsonb);

create or replace function public.abrir_comanda(p_mesa smallint, p_numero integer, p_adultos smallint, p_criancas smallint, p_garcom text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare nova public.comandas;
begin
  if p_numero is null or p_numero < 1 or p_numero > 9999 then
    raise exception 'Número de cartão inválido.' using errcode = '22023';
  end if;
  if p_adultos < 0 or p_criancas < 0 or p_adultos + p_criancas < 1 or p_adultos + p_criancas > 30 then
    raise exception 'Informe de 1 a 30 pessoas.' using errcode = '22023';
  end if;
  if p_garcom is null or length(trim(p_garcom)) < 2 then
    raise exception 'Nome do garçom ausente.' using errcode = '22023';
  end if;
  perform 1 from public.mesas where numero = p_mesa and ativa for share;
  if not found then raise exception 'Mesa indisponível.' using errcode = '22023'; end if;
  begin
    insert into public.comandas (numero, mesa_numero, adultos, criancas, garcom)
    values (p_numero, p_mesa, p_adultos, p_criancas, left(trim(p_garcom), 40)) returning * into nova;
  exception when unique_violation then
    raise exception 'Cartão já está em uso.' using errcode = '22023';
  end;
  return jsonb_build_object('id', nova.id, 'numero', nova.numero, 'mesa_numero', nova.mesa_numero,
    'adultos', nova.adultos, 'criancas', nova.criancas, 'status', nova.status, 'criada_em', nova.criada_em, 'garcom', nova.garcom);
end;
$$;

create or replace function public.adicionar_itens_comanda(p_comanda uuid, p_lote uuid, p_itens jsonb, p_garcom text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare linha jsonb; produto public.produtos_bebidas; quantidade integer; lote_existente public.comanda_lotes;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'Carrinho inválido.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_itens) not between 1 and 30 then
    raise exception 'Carrinho inválido.' using errcode = '22023';
  end if;
  if p_garcom is null or length(trim(p_garcom)) < 2 then
    raise exception 'Nome do garçom ausente.' using errcode = '22023';
  end if;
  perform 1 from public.comandas where id = p_comanda and status = 'aberta' for update;
  if not found then raise exception 'Comanda fechada ou inexistente.' using errcode = '22023'; end if;
  select * into lote_existente from public.comanda_lotes where id = p_lote;
  if found then
    if lote_existente.comanda_id <> p_comanda then raise exception 'Chave de pedido já utilizada.' using errcode = '22023'; end if;
    return jsonb_build_object('ok', true, 'repetido', true);
  end if;

  insert into public.comanda_lotes (id, comanda_id, garcom) values (p_lote, p_comanda, left(trim(p_garcom), 40));
  for linha in select value from jsonb_array_elements(p_itens) loop
    quantidade := (linha->>'quantidade')::integer;
    if quantidade < 1 or quantidade > 50 then raise exception 'Quantidade inválida.' using errcode = '22023'; end if;
    select * into produto from public.produtos_bebidas where id = (linha->>'produto_id')::uuid and ativo for share;
    if not found or produto.preco_centavos < 1 then raise exception 'Produto indisponível ou sem preço.' using errcode = '22023'; end if;
    insert into public.comanda_itens (lote_id, produto_id, nome_produto, preco_unit_centavos, quantidade)
    values (p_lote, produto.id, produto.nome, produto.preco_centavos, quantidade);
  end loop;
  return jsonb_build_object('ok', true, 'repetido', false);
end;
$$;

revoke all on function public.abrir_comanda(smallint, integer, smallint, smallint, text) from public, anon, authenticated;
revoke all on function public.adicionar_itens_comanda(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.abrir_comanda(smallint, integer, smallint, smallint, text) to service_role;
grant execute on function public.adicionar_itens_comanda(uuid, uuid, jsonb, text) to service_role;
