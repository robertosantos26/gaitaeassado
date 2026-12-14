-- Cardápio de bebidas conforme a carta atual (Gaita e Assado).
-- Execute no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- Gestão e garçons leem da mesma tabela (produtos_bebidas): categorias viram os filtros do garçom.
-- Nada é apagado: comandas antigas continuam intactas; bebidas que saíram da carta ficam indisponíveis.

-- 1) Aproveita bebidas antigas que continuam na carta (mantém o histórico)
update public.produtos_bebidas set nome = 'Bah, Guria!' where nome = 'Bah Guria'
  and not exists (select 1 from public.produtos_bebidas where nome = 'Bah, Guria!');
update public.produtos_bebidas set nome = 'Caipirinha' where nome = 'Caipirinha de cachaça'
  and not exists (select 1 from public.produtos_bebidas where nome = 'Caipirinha');

-- 2) Cadastra/atualiza tudo da carta (nome, categoria, preço em centavos, ordem)
insert into public.produtos_bebidas (nome, categoria, preco_centavos, ordem, ativo) 
select nome, categoria, preco_centavos, ordem, true from (values
  ('Água com ou sem gás', 'Águas, Sucos e Refrigerantes', 700, 110),
  ('Refrigerante e Tônica (Lata)', 'Águas, Sucos e Refrigerantes', 800, 120),
  ('Suco de Uva 280ml', 'Águas, Sucos e Refrigerantes', 1200, 130),
  ('Heineken Garrafa', 'Cervejas', 2600, 210),
  ('Original Garrafa', 'Cervejas', 2600, 220),
  ('Artesanal Garrafa', 'Cervejas', 2600, 230),
  ('Weiss Garrafa', 'Cervejas', 2600, 240),
  ('IPA Garrafa', 'Cervejas', 2600, 250),
  ('Chopp Pilsen 350ml', 'Cervejas', 1500, 260),
  ('Heineken 0.0 Long Neck', 'Cervejas', 1600, 270),
  ('Heineken Ultimate Long Neck', 'Cervejas', 1600, 280),
  ('Praya Long Neck', 'Cervejas', 1600, 290),
  ('Cachaça artesanal envelhecida em madeira (dose)', 'Destilados (dose)', 600, 310),
  ('Grappa (graspa) cristal (dose)', 'Destilados (dose)', 600, 320),
  ('Whiskey Jack Daniel''s (dose)', 'Destilados (dose)', 2300, 330),
  ('Underberg (dose)', 'Destilados (dose)', 1400, 340),
  ('Campari (dose)', 'Destilados (dose)', 1400, 350),
  ('Fernet (dose)', 'Destilados (dose)', 1400, 360),
  ('Abram Cancha', 'Coquetéis', 3300, 410),
  ('Bah, Guria!', 'Coquetéis', 3300, 420),
  ('Carqueja', 'Coquetéis', 3300, 430),
  ('Caipirinha', 'Coquetéis', 2500, 440),
  ('Aperol Spritz', 'Coquetéis', 3000, 450),
  ('Negroni', 'Coquetéis', 3000, 460),
  ('Soda Italiana (sem álcool)', 'Coquetéis', 2000, 470),
  ('Brut Casa Carelli Branco', 'Espumantes', 8500, 510),
  ('Brut Casa Carelli Rosé', 'Espumantes', 8500, 520),
  ('Brut Cantina Strapazzon Branco', 'Espumantes', 9000, 530),
  ('Brut Cantina Strapazzon Rosé', 'Espumantes', 9000, 540),
  ('Moscatel Casa Carelli Branco', 'Espumantes', 8500, 550),
  ('Moscatel Casa Carelli Rosé', 'Espumantes', 8500, 560),
  ('Moscatel Cantina Strapazzon Branco', 'Espumantes', 9000, 570),
  ('Moscatel Cantina Strapazzon Rosé', 'Espumantes', 9000, 580),
  ('Malvasia de Cândia Casa Carelli Legado', 'Vinhos Brancos', 9500, 610),
  ('Moscato Giallo Casa Carelli Legado', 'Vinhos Brancos', 9500, 620),
  ('Moscato Cantina Strapazzon', 'Vinhos Brancos', 9000, 630),
  ('Lorena Cantina Strapazzon', 'Vinhos Brancos', 9000, 640),
  ('Ancellotta Casa Carelli Legado', 'Vinhos Tintos', 12000, 710),
  ('Cabernet Sauvignon Casa Carelli Premium', 'Vinhos Tintos', 9000, 720),
  ('Merlot Casa Carelli Premium', 'Vinhos Tintos', 9000, 730),
  ('Tannat Casa Carelli Premium', 'Vinhos Tintos', 9000, 740),
  ('Cabernet Sauvignon Cantina Strapazzon', 'Vinhos Tintos', 9500, 750),
  ('Merlot Cantina Strapazzon', 'Vinhos Tintos', 9500, 760),
  ('Vinho Suave Cantina Strapazzon', 'Vinhos Tintos', 9500, 770),
  ('Vinho em Jarra Branco', 'Jarra e Taça', 4500, 810),
  ('Vinho em Jarra Tinto', 'Jarra e Taça', 4500, 820),
  ('Vinho ou Espumante em Taça 200ml', 'Jarra e Taça', 2700, 830),
  ('Experiência-Chimarrão (leva cuia e bomba)', 'Experiência', 9000, 910)
) as v(nome, categoria, preco_centavos, ordem)
on conflict (nome) do update set
  categoria = excluded.categoria, preco_centavos = excluded.preco_centavos,
  ordem = excluded.ordem, ativo = true, atualizado_em = now();

-- 3) O que não está na carta fica indisponível (não aparece para os garçons)
update public.produtos_bebidas set ativo = false, atualizado_em = now()
where ativo and nome not in (
  'Água com ou sem gás', 'Refrigerante e Tônica (Lata)', 'Suco de Uva 280ml',
  'Heineken Garrafa', 'Original Garrafa', 'Artesanal Garrafa',
  'Weiss Garrafa', 'IPA Garrafa', 'Chopp Pilsen 350ml',
  'Heineken 0.0 Long Neck', 'Heineken Ultimate Long Neck', 'Praya Long Neck',
  'Cachaça artesanal envelhecida em madeira (dose)', 'Grappa (graspa) cristal (dose)', 'Whiskey Jack Daniel''s (dose)',
  'Underberg (dose)', 'Campari (dose)', 'Fernet (dose)',
  'Abram Cancha', 'Bah, Guria!', 'Carqueja',
  'Caipirinha', 'Aperol Spritz', 'Negroni',
  'Soda Italiana (sem álcool)', 'Brut Casa Carelli Branco', 'Brut Casa Carelli Rosé',
  'Brut Cantina Strapazzon Branco', 'Brut Cantina Strapazzon Rosé', 'Moscatel Casa Carelli Branco',
  'Moscatel Casa Carelli Rosé', 'Moscatel Cantina Strapazzon Branco', 'Moscatel Cantina Strapazzon Rosé',
  'Malvasia de Cândia Casa Carelli Legado', 'Moscato Giallo Casa Carelli Legado', 'Moscato Cantina Strapazzon',
  'Lorena Cantina Strapazzon', 'Ancellotta Casa Carelli Legado', 'Cabernet Sauvignon Casa Carelli Premium',
  'Merlot Casa Carelli Premium', 'Tannat Casa Carelli Premium', 'Cabernet Sauvignon Cantina Strapazzon',
  'Merlot Cantina Strapazzon', 'Vinho Suave Cantina Strapazzon', 'Vinho em Jarra Branco',
  'Vinho em Jarra Tinto', 'Vinho ou Espumante em Taça 200ml', 'Experiência-Chimarrão (leva cuia e bomba)'
);
