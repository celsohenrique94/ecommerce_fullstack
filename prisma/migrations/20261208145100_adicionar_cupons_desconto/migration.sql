-- CreateTable
CREATE TABLE "cupom" (
    "id" SERIAL NOT NULL,
    "codigo" VARCHAR(30) NOT NULL,
    "desconto_percentual" SMALLINT NOT NULL,
    "valor_minimo_centavos" INTEGER NOT NULL DEFAULT 0,
    "valido_ate" TIMESTAMPTZ(6),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cupom_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_cupom_desconto_percentual_intervalo" CHECK ("desconto_percentual" >= 1 AND "desconto_percentual" <= 20),
    CONSTRAINT "ck_cupom_valor_minimo_nao_negativo" CHECK ("valor_minimo_centavos" >= 0)
);

-- AlterTable
ALTER TABLE "pedido"
ADD COLUMN "desconto_cupom_centavos" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "cupom_id" INTEGER,
ADD COLUMN "codigo_cupom" VARCHAR(30);

-- AddConstraint
ALTER TABLE "pedido"
ADD CONSTRAINT "ck_pedido_desconto_cupom_nao_negativo" CHECK ("desconto_cupom_centavos" >= 0);

-- CreateIndex
CREATE UNIQUE INDEX "uq_cupom_codigo" ON "cupom"("codigo");

-- CreateIndex
CREATE INDEX "idx_pedido_cupom_id" ON "pedido"("cupom_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pedido_usuario_cupom_ativo"
ON "pedido"("usuario_id", "cupom_id")
WHERE "cupom_id" IS NOT NULL AND "status" IN ('PENDENTE', 'PAGO');

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "fk_pedido_cupom" FOREIGN KEY ("cupom_id") REFERENCES "cupom"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
