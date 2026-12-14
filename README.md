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

## Calendário de reservas

O formulário aceita reservas aos sábados e domingos. Dias úteis ficam fechados por padrão; para abrir em feriados ou ocasiões especiais, selecione a data no Gestão e ative **Ativar feriado**. Para habilitar esse controle no banco, execute `supabase/agenda-reservas.sql` uma vez no SQL Editor do Supabase.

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

## Fase 4: Comandas (`/garcom` e `/gestao/comandas`)

Para ativar, execute `supabase/comandas.sql` no SQL Editor do Supabase. O script cria ou atualiza
20 mesas iniciais e o catálogo de bebidas; os preços começam em R$ 0,00 para serem preenchidos
em **Gestão → Comandas e caixa → Bebidas e preços** antes de liberar os itens aos garçons.

A aba Tamanho dos grupos resume as reservas confirmadas do dia por quantidade de pessoas e permite
imprimir ou salvar o relatório como PDF pelo navegador. A montagem física das mesas fica a critério
da equipe do restaurante.

No link único `/garcom`, a primeira tela é o mapa das mesas; a aba Reservas mantém a lista de chegadas.
Mesas ocupadas aparecem em verde, mesas com mais de uma comanda em amarelo e mesas livres em cinza.
Ao tocar numa mesa é possível retomar qualquer comanda aberta ou abrir outra para um grupo separado.

O garçom abre uma comanda por grupo, escolhe a mesa e informa adultos e crianças. A comanda recebe
um número único, mesmo quando já há outras contas na mesa. Bebidas são pesquisáveis por nome e
categoria. Ao tocar numa bebida, o garçom escolhe a quantidade e confirma o lançamento. O pedido
fica em rascunho até a revisão final. Preço e nome são copiados para cada lançamento, então mudanças
futuras no cardápio não alteram comandas abertas. O caixa
consulta pelo número ou mesa, pode cancelar um lançamento com motivo registrado e confirma o
pagamento. Nesta primeira versão, o número da comanda é digitado/buscado no caixa; QR individual
fica como próxima etapa quando o formato da impressão/recibo estiver definido.

Para atualizar o cardápio conforme a carta impressa, execute `supabase/cardapio-bebidas.sql` (preços e categorias já preenchidos).

## Avisos de novas reservas no celular

O Gestão envia notificações push aos dispositivos autorizados. Para ativar:

1. Gere um par de chaves VAPID uma única vez com `node scripts/gerar-vapid.cjs`.
2. Execute `supabase/notificacoes-push.sql` no SQL Editor do Supabase.
3. Cadastre `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` nas Environment Variables da Vercel e faça um novo deploy. O `VAPID_SUBJECT` deve ser um endereço de e-mail de contato (`mailto:`) ou URL do restaurante. Nunca compartilhe nem publique a chave privada.
4. No celular, entre no `/gestao` e toque em **Ativar avisos**. No iPhone, primeiro adicione o Gestão à Tela de Início pelo Safari e abra pelo ícone; depois permita as notificações.

Cada celular deve ativar os avisos separadamente. A reserva continua sendo salva normalmente se o serviço de push estiver indisponível.



