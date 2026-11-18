-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "status_pedido" AS ENUM ('PENDENTE', 'PAGO', 'CANCELADO');

-- CreateTable
CREATE TABLE "categoria" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(50) NOT NULL,
    "slug" VARCHAR(50) NOT NULL,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "itens_pedido" (
    "pedido_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,
    "quantidade" SMALLINT NOT NULL,
    "preco_unidade" INTEGER NOT NULL,

    CONSTRAINT "pk_itens_pedido" PRIMARY KEY ("pedido_id","produto_id")
);

-- CreateTable
CREATE TABLE "pedido" (
    "id" SERIAL NOT NULL,
    "status" "status_pedido" NOT NULL DEFAULT 'PENDENTE',
    "total_centavos" INTEGER NOT NULL,
    "stripe_sessao_id" TEXT NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produto" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "descricao" TEXT NOT NULL,
    "detalhes" JSONB NOT NULL DEFAULT '{}',
    "preco_centavos" INTEGER NOT NULL,
    "estoque" SMALLINT NOT NULL DEFAULT 0,
    "url_imagem" TEXT NOT NULL,
    "categoria_id" SMALLINT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "produto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "clerk_id" TEXT NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "admin" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_categoria_nome" ON "categoria"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categoria_slug" ON "categoria"("slug");

-- CreateIndex
CREATE INDEX "idx_itens_pedido_produto_id" ON "itens_pedido"("produto_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pedido_stripe_sessao_id" ON "pedido"("stripe_sessao_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_produto_slug" ON "produto"("slug");

-- CreateIndex
CREATE INDEX "idx_produto_categoria_id" ON "produto"("categoria_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuario_clerk_id" ON "usuario"("clerk_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuario_email" ON "usuario"("email");

-- AddForeignKey
ALTER TABLE "itens_pedido" ADD CONSTRAINT "fk_itens_pedido_pedido" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "fk_pedido_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "produto" ADD CONSTRAINT "fk_produto_categoria" FOREIGN KEY ("categoria_id") REFERENCES "categoria"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
