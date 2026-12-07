-- AlterTable
ALTER TABLE "pedido"
ADD COLUMN "frete_centavos" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "cep_entrega" VARCHAR(8),
ADD COLUMN "cidade_entrega" VARCHAR(100),
ADD COLUMN "uf_entrega" CHAR(2);

-- AddConstraint
ALTER TABLE "pedido"
ADD CONSTRAINT "ck_pedido_frete_centavos_nao_negativo" CHECK ("frete_centavos" >= 0);
