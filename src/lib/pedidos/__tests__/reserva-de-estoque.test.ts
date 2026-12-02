import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    prisma: {
        pedido: { updateMany: vi.fn() },
        $transaction: vi.fn(),
    },
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import { cancelarReservaDoPedido, confirmarPagamentoDoPedido } from "../reserva-de-estoque";

describe("confirmarPagamentoDoPedido", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("confirma somente o pedido pendente da sessão informada", async () => {
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 1 });

        const pedidoFoiConfirmado = await confirmarPagamentoDoPedido("cs_test_123");

        expect(pedidoFoiConfirmado).toBe(true);
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_test_123", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
    });

    it("não confirma de novo um pedido que já saiu de pendente", async () => {
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 0 });

        const pedidoFoiConfirmado = await confirmarPagamentoDoPedido("cs_test_123");

        expect(pedidoFoiConfirmado).toBe(false);
    });
});

describe("cancelarReservaDoPedido", () => {
    const transacaoFalsa = {
        pedido: { updateMany: vi.fn(), findUnique: vi.fn() },
        produto: { update: vi.fn() },
    };

    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.$transaction.mockImplementation(
            async (callback: (transacao: typeof transacaoFalsa) => Promise<boolean>) =>
                callback(transacaoFalsa)
        );
        transacaoFalsa.produto.update.mockResolvedValue({});
    });

    it("devolve ao estoque cada item do pedido cancelado", async () => {
        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 1 });
        transacaoFalsa.pedido.findUnique.mockResolvedValue({
            id: 1,
            itens_pedido: [
                { produto_id: 10, quantidade: 2 },
                { produto_id: 20, quantidade: 3 },
            ],
        });

        const reservaFoiLiberada = await cancelarReservaDoPedido("cs_test_123");

        expect(reservaFoiLiberada).toBe(true);
        expect(transacaoFalsa.produto.update).toHaveBeenCalledTimes(2);
        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 10 },
            data: { estoque: { increment: 2 } },
        });
        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 20 },
            data: { estoque: { increment: 3 } },
        });
    });

    it("não devolve estoque duas vezes quando o pedido já não está pendente", async () => {
        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 0 });

        const reservaFoiLiberada = await cancelarReservaDoPedido("cs_test_123");

        expect(reservaFoiLiberada).toBe(false);
        expect(transacaoFalsa.pedido.findUnique).not.toHaveBeenCalled();
        expect(transacaoFalsa.produto.update).not.toHaveBeenCalled();
    });
});
