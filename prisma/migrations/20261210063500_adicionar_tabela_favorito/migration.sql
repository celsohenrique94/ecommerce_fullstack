-- CreateTable
CREATE TABLE "favorito" (
    "usuario_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_favorito" PRIMARY KEY ("usuario_id","produto_id")
);

-- CreateIndex
CREATE INDEX "idx_favorito_produto_id" ON "favorito"("produto_id");

-- AddForeignKey
ALTER TABLE "favorito" ADD CONSTRAINT "fk_favorito_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "favorito" ADD CONSTRAINT "fk_favorito_produto" FOREIGN KEY ("produto_id") REFERENCES "produto"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
