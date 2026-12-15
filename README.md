# PetShop Store

[![Testes](https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml/badge.svg)](https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml)

Uma loja virtual de pet shop que fiz para aprender como funciona um projeto de verdade, do banco de dados até o site no ar.

**[Ver a loja](https://ecommerce-fullstack-tan-iota.vercel.app/)**

O pagamento está em modo de teste, então nada é cobrado.

![Página inicial da loja, com o assistente aberto](docs/imagens/home-assistente.jpg)

## Por que fiz

Antes desse projeto eu nunca tinha usado Next.js, TypeScript, Tailwind, Prisma nem Stripe. Também nunca tinha feito testes que abrem o navegador sozinhos e usam o site como um cliente. Fui aprendendo cada coisa conforme precisava dela.

Boa parte do trabalho foi pensar no que pode dar errado. E se duas pessoas tentarem comprar o último item ao mesmo tempo? E se alguém clicar duas vezes em finalizar o pedido? E se o banco cair enquanto o cliente olha o carrinho? A loja está preparada para essas situações.

## Como é a loja

Na página inicial ficam as ofertas, os produtos em destaque e as categorias.

![Categorias da loja](docs/imagens/categorias-rodape.jpg)

No catálogo dá para filtrar, ordenar e buscar. Fiz a busca do zero, e ela entende mesmo quando a pessoa erra uma letra: quem digita "racoa" encontra ração.

![Catálogo de produtos](docs/imagens/catalogo.jpg)

Cada produto tem sua página, com descrição, avaliações e sugestões de outros itens. Só pode avaliar quem comprou o produto nos últimos sete dias.

![Página de um produto](docs/imagens/produto-avaliacoes.jpg)

O carrinho funciona sem login. O frete é calculado pelo CEP, fica grátis a partir de R$ 200 e dá para usar cupom de desconto. A conta só é necessária na hora de pagar.

![Carrinho com frete e cupom](docs/imagens/carrinho.jpg)

Enquanto a pessoa paga, os produtos ficam reservados para ela. Se ela desistir ou o prazo acabar, eles voltam para o estoque.

Depois da compra, o cliente acompanha a entrega em Meus Pedidos. Quem tem conta também pode salvar produtos nos favoritos.

![Meus Pedidos](docs/imagens/meus-pedidos.jpg)

A loja tem ainda um assistente com inteligência artificial. Ele procura produtos, mexe no carrinho e responde sobre os pedidos do cliente.

Quem administra a loja tem um painel para cuidar dos produtos, das categorias, dos cupons e das entregas. Ele também mostra o faturamento e avisa quando um produto está acabando.

![Painel do administrador](docs/imagens/painel-admin.jpg)

E tudo funciona no celular:

<p>
  <img src="docs/imagens/mobile-home.jpg" alt="Página inicial no celular" width="280" />
  <img src="docs/imagens/mobile-catalogo.jpg" alt="Catálogo no celular" width="280" />
</p>

## Como as partes se conversam

```mermaid
flowchart LR
    cliente(["Cliente"]) --> loja
    admin(["Administrador"]) --> loja

    loja["<b>PetShop Store</b><br/>site e servidor<br/>Next.js, na Vercel"]

    loja <--> clerk["<b>Clerk</b><br/>cadastro e login"]
    loja <--> stripe["<b>Stripe</b><br/>pagamento"]
    loja --> banco[("<b>Supabase</b><br/>produtos, clientes<br/>e pedidos")]
    loja --> viacep["<b>ViaCEP</b><br/>endereço pelo CEP"]
    loja --> cloudinary["<b>Cloudinary</b><br/>fotos dos produtos"]
    loja --> groq["<b>Groq</b><br/>respostas do assistente"]

    classDef pessoa fill:#3b2416,stroke:#c2410c,color:#ffffff
    classDef centro fill:#c2410c,stroke:#9a3412,color:#ffffff
    classDef servico fill:#f5ece1,stroke:#c2410c,color:#3b2416
    class cliente,admin pessoa
    class loja centro
    class clerk,stripe,banco,viacep,cloudinary,groq servico
```

As setas duplas são dos serviços que também chamam a loja. O Stripe avisa quando um pagamento é aprovado ou expira, e o Clerk avisa quando alguém cria uma conta.

## O que usei

- Next.js, React, TypeScript e Tailwind no site
- PostgreSQL (no Supabase) e Prisma no banco de dados
- Clerk para o login e Stripe para o pagamento
- Cloudinary para as imagens, ViaCEP para o frete e Groq para o assistente
- Vitest e Playwright para os testes
- Vercel para deixar a loja no ar

Usei um agente de IA em parte do desenvolvimento. Escrevi regras para ele seguir, que estão no [CLAUDE.md](CLAUDE.md) e foram inspiradas [nestas recomendações](https://github.com/multica-ai/andrej-karpathy-skills). Os testes rodam sozinhos a cada envio para o GitHub e ajudam a mostrar se alguma mudança quebrou a loja. As fotos dos produtos, as ilustrações e os banners também foram gerados por IA.

## Como rodar

Você vai precisar do Node.js (uso a versão 24) e de contas gratuitas no Supabase, Clerk, Stripe, Cloudinary e Groq.

```bash
git clone https://github.com/celsohenrique94/ecommerce_fullstack.git
cd ecommerce_fullstack
npm install
```

Copie o arquivo `.env.example`, dê o nome de `.env` à cópia e preencha com as suas chaves. Depois crie as tabelas e abra a loja:

```bash
npx prisma migrate deploy
npm run dev
```

Ela abre em `http://localhost:3000`, ainda sem produtos.

Para rodar os testes, use `npm test`. Os que abrem o navegador rodam com `npm run test:e2e` e precisam de produtos cadastrados.

## O que falta

Enviar um e-mail de confirmação depois da compra. Para isso preciso de um domínio próprio, que ainda não tenho.
