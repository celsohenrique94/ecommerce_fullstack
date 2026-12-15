# PetShop Store

[![Testes](https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml/badge.svg)](https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml)

Protótipo de uma loja virtual para um pet shop que quer vender pela internet. O cliente encontra os produtos, calcula o frete, paga e acompanha a entrega. Quem cuida da loja controla estoque, cupons e pedidos em um painel, sem precisar mexer no código.

**[Ver a loja](https://ecommerce-fullstack-tan-iota.vercel.app/)**

O pagamento está em modo de teste, então nada é cobrado. Para simular uma compra, use o cartão de teste do Stripe: número `4242 4242 4242 4242`, qualquer validade futura e qualquer código de três números. **Não use um cartão de verdade.**

![Página inicial da loja, com o assistente aberto](docs/imagens/home-assistente.jpg)

## Por que fiz

Queria passar por tudo o que um projeto de verdade pede, do banco de dados até o site no ar, e não só fazer um exercício. Antes dele, eu nunca tinha usado Next.js, TypeScript, Tailwind, Prisma nem Stripe. Também nunca tinha feito testes que abrem o navegador sozinhos e usam o site como um cliente. Fui aprendendo cada coisa conforme precisava dela.

Boa parte do trabalho foi cuidar do que pode dar errado.

**E se duas pessoas tentarem comprar o último item ao mesmo tempo?** Só uma consegue. O PostgreSQL confere o estoque e desconta a quantidade em um passo só, então não sobra espaço para a segunda compra entrar no meio. Uso uma transação do Prisma para isso: ou o estoque é reservado e o pedido é criado, ou nada é gravado.

**E se alguém clicar duas vezes em finalizar o pedido?** O botão trava no primeiro clique. Se mesmo assim chegarem dois pedidos iguais quase juntos, entra a idempotência, que é garantir que repetir a mesma ação não tenha efeito em dobro. Os dois pedidos levam a mesma chave de idempotência para o Stripe, que entende que é uma compra só e devolve o mesmo link de pagamento. E se a pessoa sair do pagamento e montar o mesmo carrinho de novo, recebe o link que já estava aberto, enquanto ele valer.

**E se o banco cair enquanto o cliente olha o carrinho?** Aparece um aviso com um botão para tentar de novo, e nenhum item se perde. O carrinho fica guardado no próprio navegador, com o Zustand, e o banco só informa o preço e o estoque do momento.

As três situações são simuladas nos testes, feitos com o Vitest.

## Como é a loja

Na página inicial ficam as ofertas, os produtos em destaque e as categorias.

![Categorias da loja](docs/imagens/categorias-rodape.jpg)

No catálogo dá para filtrar, ordenar e buscar. A busca foi feita do zero e entende mesmo quando a pessoa erra uma letra: quem digita "racoa" encontra ração.

![Catálogo de produtos](docs/imagens/catalogo.jpg)

Para não consultar o banco a cada visita, os produtos ficam guardados em cache, um recurso do Next.js. O risco é mostrar um preço ou estoque antigo, então a loja renova o cache quando um produto é editado ou comprado. No carrinho e na hora de fechar o pedido, ela nem usa o cache: confere tudo direto no banco.

Cada produto tem sua página, com descrição, avaliações e sugestões de outros itens. Só pode avaliar quem comprou o produto nos últimos sete dias.

![Página de um produto](docs/imagens/produto-avaliacoes.jpg)

O carrinho funciona sem login. O frete é calculado pelo CEP, fica grátis a partir de R$ 200 (eu escolhi esse valor) e dá para usar cupom de desconto. A conta só é necessária na hora de pagar.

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

Quase todos esses serviços só respondem quando a loja pergunta alguma coisa. O Stripe e o Clerk, que têm setas nos dois sentidos, também procuram a loja por conta própria, usando webhooks: quando algo acontece lá, eles mandam uma mensagem para um endereço do site.

- **Stripe:** o pagamento é feito na página dele, e o cliente pode fechar a aba antes de voltar. Por isso é o aviso do Stripe que confirma a compra. Se o pagamento foi aprovado, o pedido passa para pago. Se o prazo acabou, o pedido é cancelado e os produtos voltam para o estoque.
- **Clerk:** a conta é criada nele, e a senha nunca passa pelo meu banco. Quando alguém se cadastra ou muda os dados, o aviso traz o nome e o e-mail, e a loja salva uma cópia para ligar os pedidos àquele cliente.

Cada aviso vem assinado, e a loja confere a assinatura antes de aceitar. Assim, ninguém consegue inventar um pagamento.

## O que usei

- Next.js, React, TypeScript e Tailwind no site
- PostgreSQL (no Supabase) e Prisma no banco de dados
- Clerk para o login e Stripe para o pagamento
- Cloudinary para as imagens, ViaCEP para o frete e Groq para o assistente
- Vitest e Playwright para os testes
- Vercel para deixar a loja no ar

## Como usei IA

Comecei o projeto sem o agente de IA. Quando passei a usá-lo, a base já existia: o catálogo, o carrinho, o banco no Supabase, o login com o Clerk e o pagamento com o Stripe. Dali em diante, ele ajudou a criar partes novas, revisar o código, escrever testes e corrigir erros.

Em vez de só pedir código, tentei aplicar a ideia de *harness*: montar em volta do agente as regras, os limites e as conferências que ele precisa seguir.

- **Regras:** ficam no [CLAUDE.md](CLAUDE.md). Ele deve explicar o que pretende fazer, perguntar quando houver risco e mudar só o que foi pedido. Parte delas foi inspirada [nestas recomendações](https://github.com/multica-ai/andrej-karpathy-skills).
- **Limites:** ele trabalha com um banco de testes, separado do banco do site, e só envia código com a minha autorização.
- **Conferências:** cada mudança passa pelos testes, pela checagem de tipos e pelo lint, no meu computador e de novo no GitHub.

O agente também encontrou erros que eu nem sabia que existiam. Um deles: o carrinho perdia os itens quando o banco caía. Antes da correção, um teste teve que falhar e provar o defeito. Depois, a queda do banco foi simulada no navegador para confirmar que os itens continuavam lá.

As fotos dos produtos, as ilustrações e os banners também foram gerados por IA.

## Como rodar

Você vai precisar do [Node.js](https://nodejs.org/) (uso a versão 24) e de contas gratuitas no [Supabase](https://supabase.com/), [Clerk](https://clerk.com/), [Stripe](https://stripe.com/), [Cloudinary](https://cloudinary.com/) e [Groq](https://console.groq.com/).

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

Enviar um e-mail de confirmação depois da compra. Vou usar o Resend. Cheguei a tentar, mas para enviar e-mails aos clientes ele exige um domínio próprio, que ainda não tenho.
