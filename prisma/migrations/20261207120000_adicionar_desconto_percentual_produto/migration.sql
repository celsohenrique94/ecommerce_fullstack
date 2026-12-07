-- AlterTable
ALTER TABLE "produto" ADD COLUMN "desconto_percentual" SMALLINT NOT NULL DEFAULT 0;

-- AddConstraint
ALTER TABLE "produto" ADD CONSTRAINT "ck_produto_desconto_percentual_intervalo" CHECK ("desconto_percentual" >= 0 AND "desconto_percentual" <= 65);
