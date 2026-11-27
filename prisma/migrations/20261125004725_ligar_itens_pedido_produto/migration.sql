-- DropForeignKey
ALTER TABLE "itens_pedido" DROP CONSTRAINT "fk_itens_pedido_pedido";

-- AddForeignKey
ALTER TABLE "itens_pedido" ADD CONSTRAINT "fk_itens_pedido_pedido" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "itens_pedido" ADD CONSTRAINT "fk_itens_pedido_produto" FOREIGN KEY ("produto_id") REFERENCES "produto"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
