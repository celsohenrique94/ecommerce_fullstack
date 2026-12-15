<div align="center">

# 🐾 PetShop Store

**E-commerce full-stack completo de pet shop** — vitrine responsiva, busca inteligente, frete por CEP, cupons, pagamento real, acompanhamento de pedidos, avaliações com estrelas, favoritos, assistente virtual com IA, painel administrativo e testes automatizados.

<p>
  <a href="https://ecommerce-fullstack-tan-iota.vercel.app/" target="_blank">
    <img src="https://img.shields.io/badge/Acessar_Loja_Online-Vercel-c2410c?style=for-the-badge&logo=vercel&logoColor=white" alt="Acessar Loja Online na Vercel" />
  </a>
</p>

<p>
  <a href="https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml">
    <img src="https://github.com/celsohenrique94/ecommerce_fullstack/actions/workflows/ci.yml/badge.svg" alt="Status do CI" />
  </a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma&logoColor=white" alt="Prisma 7" />
  <img src="https://img.shields.io/badge/Testes_Unitários-400%2B_passando-16a34a?logo=vitest&logoColor=white" alt="Mais de 400 testes unitários" />
  <img src="https://img.shields.io/badge/Testes_E2E-10_passando-2ead33?logo=playwright&logoColor=white" alt="10 testes E2E" />
</p>

<p>
  <a href="#demonstracao">Demonstração</a> ·
  <a href="#sobre">Sobre e Aprendizados</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#backend">Backend</a> ·
  <a href="#tecnologias">Tecnologias</a> ·
  <a href="#como-rodar">Como rodar</a>
</p>

</div>

---

<a id="demonstracao"></a>

## 📸 Demonstração

### Página Inicial e Assistente Virtual com IA
![Página inicial com carrossel de ofertas, produtos em destaque e assistente virtual respondendo busca real](docs/imagens/home-assistente.jpg)

### Vitrine, Produto e Fluxo de Compra (Desktop)

| Categorias Ilustradas e Rodapé | Catálogo com Busca, Filtros e Paginação |
| :---: | :---: |
| ![Categorias ilustradas em 2D e rodapé da loja](docs/imagens/categorias-rodape.jpg) | ![Catálogo com menu de categorias, favoritos e botão Carregar mais](docs/imagens/catalogo.jpg) |

| Página do Produto, Avaliações e Relacionados | Carrinho com Frete por CEP e Cupom Aplicado |
| :---: | :---: |
| ![Detalhes do produto com desconto, ficha técnica, estrelas de avaliação e produtos relacionados](docs/imagens/produto-avaliacoes.jpg) | ![Carrinho com cálculo de frete grátis e cupom DESCONTO15 aplicado](docs/imagens/carrinho.jpg) |

| Acompanhamento de Pedidos (Cliente) | Painel Administrativo |
| :---: | :---: |
| ![Meus Pedidos com status de pagamento, entrega, cupom e frete](docs/imagens/meus-pedidos.jpg) | ![Painel Admin com resumo de faturamento, entregas e alertas de estoque](docs/imagens/painel-admin.jpg) |

### Experiência Mobile

| Página Inicial (Celular) | Catálogo (Celular) |
| :---: | :---: |
| <img src="docs/imagens/mobile-home.jpg" alt="Página inicial no celular com menu hambúrguer e assistente flutuante" width="260" /> | <img src="docs/imagens/mobile-catalogo.jpg" alt="Catálogo no celular com seletor de categorias, busca e cards responsivos" width="260" /> |

> [!NOTE]
> **Sobre as imagens:** todas as imagens utilizadas na loja (fotos de produtos, ilustrações de categorias, banners promocionais e card de compartilhamento) foram geradas por Inteligência Artificial exclusivamente para fins demonstrativos e de portfólio.

---

<a id="sobre"></a>

## 💡 Sobre o Projeto e Aprendizados

Este projeto nasceu como um **laboratório prático** com o objetivo de **entender e simular a dinâmica de um projeto real** — do planejamento e integrações externas até os testes automatizados e a publicação. Antes dele, eu não tinha contato prévio com **Next.js, TypeScript, Tailwind CSS, Prisma, Supabase, Zustand, Zod, Clerk, Stripe, Cloudinary, Groq, Vitest, Playwright, GitHub Actions e Vercel** — cada parte foi construída, testada e ajustada a partir de problemas reais do dia a dia.

Ao longo da evolução do repositório, também aprofundei na prática:
- **Organização com Git e GitHub:** entregas separadas por funcionalidade (um passo de cada vez) e checagem automática de qualidade toda vez que o código sobe para o GitHub.
- **Confiabilidade no servidor:** tratamento de quedas de banco ou serviços externos, controle de estoque para evitar vendas duplicadas e garantia de que ações repetidas (como um clique duplo ou um aviso reenviado pelo meio de pagamento) nunca cobrem nem descontem duas vezes.
- **Testes em dois níveis:** além dos testes individuais (**mais de 400 testes unitários**), adicionei pela primeira vez testes que abrem um navegador real e percorrem a loja como um cliente (**10 testes de fluxo completo com Playwright**).
- **Uso de IA com base em Harness Engineering:** utilizei um agente de IA em parte do desenvolvimento aplicando conceitos iniciais de *Harness Engineering* — criar um ambiente com regras claras do projeto (`CLAUDE.md`, `AGENTS.md`), diretrizes inspiradas nas [recomendações de Andrej Karpathy para programação com IA](https://github.com/multica-ai/andrej-karpathy-skills), roteiro de conferência, alinhamento humano antes de alterar código e travas automáticas (testes, validação de tipos e CI) para guiar o agente e garantir que cada mudança não quebre o restante da loja.

---

<a id="funcionalidades"></a>

## 🛍️ 1. Funcionalidades do Projeto

Clique em cada seção abaixo para ver os detalhes completos:

<details open>
<summary><strong>🏪 Loja e Navegação do Cliente</strong></summary>

- **Página Inicial:**
  - Barra de busca com sugestões automáticas enquanto o cliente digita (mostrando foto, nome e preço já com desconto).
  - Carrossel de banners promocionais automático (troca a cada 7 segundos, com setas, indicadores e suporte a deslizar no celular), exibindo ofertas, aviso de frete grátis acima de R$ 200,00 e um banner próprio para cada cupom ativo.
  - Prateleira de **Produtos em Destaque**, banner de acesso ao catálogo e **8 categorias com ilustrações padronizadas**.
- **Catálogo de Produtos (`/produto`):**
  - **Busca inteligente feita do zero** (sem biblioteca pronta): ignora acentos e maiúsculas/minúsculas, tolera pequenos erros de digitação (como letras trocadas ou faltando — ex.: *"racoa"* encontra *"Ração"*) e ordena por relevância dando mais peso ao **nome do produto**, depois **categoria** e por fim **descrição**, tudo de forma instantânea sem disparar novas consultas ao banco a cada letra digitada.
  - Filtros por categoria, aba de **Ofertas** (somente itens em promoção), ordenação (padrão, menor preço, maior preço e maior desconto) e paginação com botão **"Carregar mais"** (20 itens por vez, reiniciando ao mudar filtros).
- **Página de Detalhes do Produto (`/produto/[slug]`):**
  - Foto em alta qualidade sem cortes, preço original riscado, preço promocional com selo de desconto (`-X%`), controle de quantidade respeitando o estoque e botão **Comprar agora**.
  - Descrição completa e ficha técnica personalizada por produto.
  - **Avaliações de clientes:** nota média com estrelas douradas (incluindo meia estrela), lista de comentários e formulário interativo de 1 a 5 estrelas liberado **apenas para quem comprou aquele produto nos últimos 7 dias** (1 avaliação por compra).
  - Seção **"Você também pode gostar"** com até 4 produtos relacionados.
  - **Prévia personalizada para WhatsApp e redes sociais:** tanto o link principal da loja quanto o link de qualquer produto geram automaticamente um cartão com foto, título e preço.
- **Cabeçalho, Rodapé e Experiência Mobile:**
  - Cabeçalho fixo no topo (acompanha a rolagem), com logo própria, ícone da patinha na aba do navegador, destaque da página atual e contador de itens no carrinho.
  - No celular, o menu vira uma barra limpa com **menu hambúrguer** retrátil, mantendo carrinho e acesso à conta sempre visíveis.
  - Rodapé integrado à identidade visual da loja e página **404 personalizada** para endereços inexistentes.

</details>

<details>
<summary><strong>🛒 Carrinho, Frete, Cupons e Pagamento</strong></summary>

- **Carrinho de acesso livre (`/carrinho`):** funciona sem exigir login, salva os itens no navegador, ajusta quantidades, remove itens indisponíveis automaticamente e atualiza a quantidade quando o cliente usa "Comprar agora".
- **Cálculo de frete por CEP:** busca automática de cidade, estado e região, mostra prazo estimado e informa quanto falta para ganhar **frete grátis (acima de R$ 200,00)**.
- **Cupons de desconto:** valida código, validade, valor mínimo, limite de até 20%, **1 uso por cliente** e recalcula o frete grátis sobre o valor já com desconto.
- **Checkout com pagamento real (Stripe):**
  - Exige login e CEP antes de seguir para o pagamento.
  - **Reserva automática de estoque:** ao iniciar o pagamento, os itens ficam reservados para evitar venda duplicada; se o pagamento expirar ou for cancelado, o estoque (e eventual cupom) volta automaticamente para a loja.
  - Sincroniza automaticamente o status do pedido e o endereço confirmado quando o pagamento é concluído.

</details>

<details>
<summary><strong>👤 Conta do Cliente (Login, Meus Pedidos e Favoritos)</strong></summary>

- **Cadastro, Login e Recuperação de Senha:** telas brancas e limpas (sem poluição visual do menu), verificação por código enviado no e-mail e redirecionamento automático de quem já está logado.
- **Meus Pedidos (`/meus-pedidos`):** histórico paginado com **"Carregar mais"** (10 pedidos por vez), itens, valores, cupom aplicado, frete, opção de retomar pagamento ou cancelar pedido pendente e acompanhamento do **status de entrega** (*Aguardando envio → Em separação → Enviado → Entregue*).
- **Lista de Favoritos (`/favoritos`):** coração discreto nos cards e na página do produto, salvo na conta do cliente no banco de dados (sincronizado entre celular e computador) com página dedicada para gerenciar os itens salvos.

</details>

<details>
<summary><strong>🤖 Assistente Virtual com Inteligência Artificial</strong></summary>

- Botão flutuante com destaque animado (anel pulsante e balão *"Precisa de ajuda?"* dispensável).
- Consulta produtos reais no catálogo (incluindo promoções e ficha técnica), vê/adiciona/remove itens do carrinho com confirmação do cliente e consulta pedidos e status de entrega de quem está logado.
- Possui limite de mensagens por minuto para evitar abusos, proteção contra alterações no histórico da conversa e orienta o cliente para o Carrinho, Meus Pedidos, Favoritos e Avaliações sem inventar preços, cupons ou prazos.

</details>

<details>
<summary><strong>🛠️ Painel Administrativo (<code>/admin</code>)</strong></summary>

- Acesso restrito exclusivamente a contas administradoras.
- **Resumo gerencial:** faturamento dos últimos 30 dias, faturamento total, entregas em andamento e alerta de produtos ativos com estoque baixo ou esgotado.
- **Gestão de Produtos e Categorias:** cadastro e edição com **envio direto de imagem** do computador/celular (organizando automaticamente nas pastas `produtos` e `categorias` do Cloudinary), além de aceitar link manual.
- **Gestão de Cupons:** cadastro e edição de código, percentual de desconto, valor mínimo, validade e ativar/desativar.
- **Gestão de Pedidos (`/admin/pedidos`):** cards de resumo, busca por cliente/ID/cupom/produto, filtros por status de pagamento e **status de entrega**, paginação **"Carregar mais"** (10 por vez) e atualização manual do andamento da entrega.

</details>

---

<a id="backend"></a>

## ⚙️ 2. Como o Backend Funciona

Toda a parte de servidor foi organizada dentro do próprio Next.js, separando o que é **ação interna da loja**, o que é **integração externa**, o que é **proteção de acesso** e o que é **consulta ao banco**:

```mermaid
flowchart LR
    Cliente["Cliente (Desktop / Celular)"] --> Proxy

    subgraph Servidor["Servidor (Next.js 16)"]
        Proxy["Controle de Acesso (proxy.ts)"]
        Acoes["Ações do Servidor (src/lib/acoes)"]
        APIs["Rotas de API e Webhooks (src/app/api)"]
        Proxy --> Acoes
        Proxy --> APIs
    end

    subgraph Externos["Banco de Dados e Integrações"]
        DB["PostgreSQL (Supabase + Prisma 7)"]
        Stripe["Stripe (Pagamentos)"]
        Clerk["Clerk (Login e Cadastro)"]
        ViaCEP["ViaCEP (Frete por CEP)"]
        Groq["Groq (Assistente IA)"]
        Cloudinary["Cloudinary (Imagens)"]
    end

    Acoes --> DB
    Acoes --> Stripe
    Acoes --> ViaCEP
    APIs --> DB
    APIs --> Groq
    APIs --> Cloudinary
    Stripe -->|Webhook| APIs
    Clerk -->|Webhook| APIs
```

<details>
<summary><strong>⚡ Ações do Servidor (<code>src/lib/acoes/</code>)</strong></summary>

Em vez de criar dezenas de rotas separadas só para formulários e botões, as operações principais rodam diretamente no servidor com validação própria antes de gravar no banco:
- **Checkout e estoque (`pedidos.ts` e `reserva-de-estoque.ts`):** recalcula preços, descontos, cupom e frete no servidor (nunca confia no valor vindo do navegador), reserva o estoque em uma operação única no banco, reaproveita sessões de pagamento ainda abertas e devolve o estoque caso uma compra expire sem concluir.
- **Pedidos do cliente (`meus-pedidos.ts`):** permite retomar um pagamento ainda válido ou cancelar um pedido pendente liberando os itens reservados.
- **Frete e cupons (`frete.ts` e `cupom.ts`):** consulta o endereço do CEP, calcula o frete por região e garante que cada cupom só seja usado uma vez por cliente.
- **Favoritos e avaliações (`favoritos.ts` e `avaliacao.ts`):** salva/remove favoritos sem erro mesmo com cliques duplos e confirma no banco se o cliente comprou o item nos últimos 7 dias antes de aceitar uma avaliação.
- **Painel administrativo:** todas as ações de criar/editar produtos, categorias, cupons e atualizar entregas revalidam no servidor se a conta logada realmente é administradora.

</details>

<details>
<summary><strong>🔌 Rotas de API e Integrações (<code>src/app/api/</code>)</strong></summary>

A loja expõe apenas 4 rotas HTTP diretas, onde existe comunicação com serviços externos ou envio de arquivos:

| Rota | O que faz | Proteção |
| --- | --- | --- |
| `POST /api/webhook/stripe` | Confirma pagamento, atualiza endereço confirmado e devolve estoque se a sessão expirar | Verificação oficial da assinatura do Stripe + operação idempotente |
| `POST /api/webhook/clerk` | Mantém os usuários cadastrados e atualizados no banco da loja | Verificação oficial da assinatura Svix |
| `POST /api/chat` | Conecta o assistente virtual ao Groq e executa consultas reais no banco e no carrinho | Assinatura do histórico da conversa + limite de requisições por IP |
| `POST /api/admin/upload-imagem` | Envia imagens direto para as pastas `produtos` e `categorias` no Cloudinary | Checagem de conta admin, formato/tamanho (5 MB) e assinatura SHA-1 |

</details>

<details>
<summary><strong>🛡️ Proteção de Acesso, Banco de Dados e Velocidade</strong></summary>

- **Porta de entrada (`src/proxy.ts`):** intercepta acessos antes de a página abrir — envia visitantes para `/login` em páginas privadas, impede que quem já está logado abra login/cadastro e bloqueia qualquer acesso não autorizado ao `/admin` e `/api/admin`.
- **Banco de dados (`prisma/schema.prisma`):** 8 tabelas principais (`usuario`, `categoria`, `produto`, `pedido`, `itens_pedido`, `cupom`, `avaliacao` e `favorito`), com histórico de **10 migrations**, regras de integridade, índices para manter consultas rápidas e limite de conexões configurado para manter o banco estável no plano gratuito do Supabase.
- **Cache inteligente (`src/lib/dados/`):** dados muito acessados da vitrine (produtos, categorias, banners e avaliações) ficam guardados temporariamente para acelerar o carregamento e são renovados na hora sempre que o admin salva uma edição — sem nunca guardar telas de erro no cache.

</details>

---

## ✅ 3. Boas Práticas e Qualidade

- **Layout responsivo:** todas as telas se adaptam a celular, tablet e desktop sem cortes nem rolagem lateral.
- **Telas de carregamento (Skeletons):** mostram blocos animados no formato do conteúdo enquanto os dados carregam.
- **Tratamento de falhas externas:** se o banco, a consulta de CEP ou o envio de imagem falharem, a loja exibe uma mensagem clara com opção de tentar novamente sem quebrar a página.
- **Resposta imediata na tela:** ações como favoritar respondem na hora enquanto salvam no banco em segundo plano (desfazendo automaticamente se der erro).
- **Testes automatizados em dois níveis:**
  - **Mais de 400 testes unitários** (76 arquivos) validando cálculos, regras de negócio, rotas e componentes.
  - **10 testes de fluxo completo no navegador (Playwright)** simulando busca, compra, frete, cupom, responsividade no celular e bloqueios de segurança.
- **Checagem automática na nuvem (GitHub Actions):** a cada envio para o repositório, o GitHub instala o projeto do zero e roda testes, verificação de tipos e padronização de código automaticamente.

---

<a id="tecnologias"></a>

## 🧰 4. Ferramentas e Tecnologias

| Camada | Ferramentas | Papel no projeto |
| --- | --- | --- |
| **Base e Interface** | Next.js 16, React 19, TypeScript | Estrutura principal da loja, páginas e servidor com verificação de tipos |
| **Visual** | Tailwind CSS 4, FontAwesome, Google Fonts | Layout responsivo, ícones e tipografia (`Fredoka` e `Plus Jakarta Sans`) |
| **Estado e Validação** | Zustand, Zod | Controle do carrinho/favoritos na tela e validação de dados no servidor |
| **Banco de Dados** | PostgreSQL (Supabase), Prisma 7 | Armazenamento principal, modelagem e histórico de migrations |
| **Serviços Externos** | Clerk, Stripe, Cloudinary, ViaCEP, Groq | Login, pagamentos, upload de imagens, frete por CEP e assistente de IA |
| **Testes e Qualidade** | Vitest, Testing Library, Playwright, ESLint, GitHub Actions | Mais de 400 testes unitários, 10 testes E2E no navegador e validação automática no push |

---

<a id="como-rodar"></a>

## 🚀 5. Como Rodar o Projeto Localmente

### Pré-requisitos
- **Node.js 20+** (recomendado Node 24)
- Contas configuradas (em modo de teste/gratuito) no **Supabase** (ou PostgreSQL local), **Clerk**, **Stripe**, **Cloudinary** e **Groq**.

### Passo a passo

1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/celsohenrique94/ecommerce_fullstack.git
   cd ecommerce_fullstack
   npm install
   ```

2. **Configure as variáveis de ambiente:**
   Copie o arquivo modelo [`.env.example`](.env.example) para `.env` na raiz do projeto e preencha com suas chaves:
   ```bash
   cp .env.example .env
   ```

3. **Crie as tabelas no banco de dados:**
   ```bash
   npx prisma migrate deploy
   ```

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   A loja ficará disponível em `http://localhost:3000`.

### Comandos úteis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe a loja em modo de desenvolvimento (`localhost:3000`) |
| `npm run build` | Gera a versão otimizada de produção |
| `npm start` | Inicia a loja usando o build de produção |
| `npm test` | Roda todos os testes unitários (mais de 400, com Vitest) |
| `npm run test:e2e` | Compila a loja e roda os 10 testes reais no navegador (Playwright) |
| `npm run lint` | Verifica regras de padronização de código (ESLint) |

---

## 🗺️ 6. Próximos Passos

> [!TIP]
> **E-mail automático de confirmação de pedido (Resend):** o projeto ainda não envia e-mails transacionais após a compra porque está sem domínio próprio configurado, mas o fluxo de confirmação do pagamento já está preparado para disparar o resumo do pedido assim que um domínio for conectado ao Resend.
