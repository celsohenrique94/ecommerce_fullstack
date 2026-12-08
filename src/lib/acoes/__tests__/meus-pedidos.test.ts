import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    updateTag: vi.fn(),
    prisma: {
        pedido: {
            findFirst: vi.fn(),
            updateMany: vi.fn(),
        },
        $transaction: vi.fn(),
    },
    recuperarSessaoCheckout: vi.fn(),
    expirarSessaoCheckout: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("next/cache", () => ({
    updateTag: mocks.updateTag,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

vi.mock("@/lib/stripe", () => ({
    stripe: {
        checkout: {
            sessions: {
                retrieve: mocks.recuperarSessaoCheckout,
                expire: mocks.expirarSessaoCheckout,
            },
        },
    },
}));

import { cancelarPedido, retomarPagamento } from "../meus-pedidos";

const URL_DA_SESSAO_STRIPE = "https://checkout.stripe.com/c/pay/cs_test_123";

const pedidoPendente = {
    id: 1,
    status: "PENDENTE",
    stripe_sessao_id: "cs_test_123",
    itens_pedido: [{ produto_id: 1, quantidade: 2 }],
};

describe("retomarPagamento", () => {
    const transacaoFalsa = {
        pedido: { updateMany: vi.fn(), findUnique: vi.fn() },
        produto: { update: vi.fn() },
    };

    beforeEach(() => {
        vi.resetAllMocks();

        mocks.auth.mockResolvedValue({ userId: "usuario_clerk" });
        mocks.prisma.pedido.findFirst.mockResolvedValue(pedidoPendente);
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 1 });
        mocks.prisma.$transaction.mockImplementation(
            async (callback: (transacao: typeof transacaoFalsa) => Promise<boolean>) =>
                callback(transacaoFalsa)
        );

        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 1 });
        transacaoFalsa.pedido.findUnique.mockResolvedValue({
            id: 1,
            itens_pedido: [{ produto_id: 1, quantidade: 2 }],
        });
        transacaoFalsa.produto.update.mockResolvedValue({});
    });

    it("devolve a URL quando a sessão do Stripe ainda está aberta", async () => {
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "open",
            url: URL_DA_SESSAO_STRIPE,
        });

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.recuperarSessaoCheckout).toHaveBeenCalledWith("cs_test_123");
    });

    it("confirma no banco um pagamento concluído cujo webhook pode ter sido perdido", async () => {
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "complete",
            payment_status: "paid",
        });

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ erro: "PAGO" });
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_test_123", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
    });

    it("não libera o estoque de uma sessão concluída sem pagamento confirmado", async () => {
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "complete",
            payment_status: "unpaid",
        });

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ erro: "EXPIRADO" });
        expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("devolve o estoque de uma sessão expirada que passou do prazo", async () => {
        mocks.recuperarSessaoCheckout.mockResolvedValue({ status: "expired" });

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ erro: "EXPIRADO" });
        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { estoque: { increment: 2 } },
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("produtos");
        expect(mocks.updateTag).toHaveBeenCalledWith("produto");
    });

    it("não consulta o Stripe quando o pedido já está pago no banco", async () => {
        mocks.prisma.pedido.findFirst.mockResolvedValue({
            ...pedidoPendente,
            status: "PAGO",
        });

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ erro: "PAGO" });
        expect(mocks.recuperarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("retorna GENERICO quando o banco falha ao retomar o pagamento", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.pedido.findFirst.mockRejectedValue(new Error("db fora"));

        const resultado = await retomarPagamento(1);

        expect(resultado).toEqual({ erro: "GENERICO" });
        consoleError.mockRestore();
    });
});

describe("cancelarPedido", () => {
    const transacaoFalsa = {
        pedido: { updateMany: vi.fn(), findUnique: vi.fn() },
        produto: { update: vi.fn() },
    };

    beforeEach(() => {
        vi.resetAllMocks();

        mocks.auth.mockResolvedValue({ userId: "usuario_clerk" });
        mocks.prisma.pedido.findFirst.mockResolvedValue(pedidoPendente);
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 1 });
        mocks.prisma.$transaction.mockImplementation(
            async (callback: (transacao: typeof transacaoFalsa) => Promise<boolean>) =>
                callback(transacaoFalsa)
        );

        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 1 });
        transacaoFalsa.pedido.findUnique.mockResolvedValue({
            id: 1,
            itens_pedido: [{ produto_id: 1, quantidade: 2 }],
        });
        transacaoFalsa.produto.update.mockResolvedValue({});
    });

    it("cancela o pedido e devolve o estoque reservado", async () => {
        mocks.expirarSessaoCheckout.mockResolvedValue({});

        const resultado = await cancelarPedido(1);

        expect(resultado).toEqual({ ok: true });
        expect(mocks.expirarSessaoCheckout).toHaveBeenCalledWith("cs_test_123");
        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { estoque: { increment: 2 } },
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("produtos");
        expect(mocks.updateTag).toHaveBeenCalledWith("produto");
    });

    it("confirma o pagamento quando a sessão já foi concluída", async () => {
        mocks.expirarSessaoCheckout.mockRejectedValue(new Error("Sessão já concluída"));
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "complete",
            payment_status: "paid",
        });

        const resultado = await cancelarPedido(1);

        expect(resultado).toEqual({ erro: "PAGO" });
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_test_123", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
        expect(transacaoFalsa.produto.update).not.toHaveBeenCalled();
    });

    it("retorna GENERICO quando o banco falha ao cancelar o pedido", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.pedido.findFirst.mockRejectedValue(new Error("db fora"));

        const resultado = await cancelarPedido(1);

        expect(resultado).toEqual({ erro: "GENERICO" });
        consoleError.mockRestore();
    });
});
