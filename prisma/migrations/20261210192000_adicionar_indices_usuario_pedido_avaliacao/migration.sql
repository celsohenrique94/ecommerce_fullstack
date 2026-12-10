-- Índices para acelerar consultas de pedidos e avaliações por usuário
CREATE INDEX IF NOT EXISTS "idx_pedido_usuario_id" ON "pedido"("usuario_id");
CREATE INDEX IF NOT EXISTS "idx_avaliacao_usuario_id" ON "avaliacao"("usuario_id");
