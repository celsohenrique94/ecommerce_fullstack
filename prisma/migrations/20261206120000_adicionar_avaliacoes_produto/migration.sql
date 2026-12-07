-- CreateTable
CREATE TABLE "avaliacao" (
    "id" SERIAL NOT NULL,
    "nota" SMALLINT NOT NULL,
    "comentario" TEXT,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,
    "pedido_id" INTEGER NOT NULL,

    CONSTRAINT "avaliacao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_avaliacao_nota_intervalo" CHECK ("nota" >= 1 AND "nota" <= 5)
);

-- CreateIndex
CREATE INDEX "idx_avaliacao_produto_id" ON "avaliacao"("produto_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_avaliacao_pedido_produto" ON "avaliacao"("pedido_id", "produto_id");

-- AddForeignKey
ALTER TABLE "avaliacao" ADD CONSTRAINT "fk_avaliacao_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "avaliacao" ADD CONSTRAINT "fk_avaliacao_produto" FOREIGN KEY ("produto_id") REFERENCES "produto"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "avaliacao" ADD CONSTRAINT "fk_avaliacao_pedido" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE NO ACTION;