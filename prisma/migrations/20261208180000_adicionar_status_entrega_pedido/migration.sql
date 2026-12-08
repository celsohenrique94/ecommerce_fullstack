-- CreateEnum
CREATE TYPE "status_entrega" AS ENUM ('AGUARDANDO_ENVIO', 'EM_SEPARACAO', 'ENVIADO', 'ENTREGUE');

-- AlterTable
ALTER TABLE "pedido"
ADD COLUMN "status_entrega" "status_entrega" NOT NULL DEFAULT 'AGUARDANDO_ENVIO';
