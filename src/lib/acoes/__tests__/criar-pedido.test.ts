import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    updateTag: vi.fn(),
    prisma: {
        usuario: { findUnique: vi.fn() },
        produto: { findMany: vi.fn() },
        pedido: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            updateMany: vi.fn(),
        },
        $transaction: vi.fn(),
    },
    criarSessaoCheckout: vi.fn(),
    recuperarSessaoCheckout: vi.fn(),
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
                create: mocks.criarSessaoCheckout,
                retrieve: mocks.recuperarSessaoCheckout,
            },
        },
    },
}));

import { criarPedido } from "../pedidos";

const URL_DA_SESSAO_STRIPE = "https://checkout.stripe.com/c/pay/cs_test_123";

const produtoDoBanco = {
    id: 1,
    nome: "Racao Premium",
    preco_centavos: 5000,
    desconto_percentual: 0,
    estoque: 10,
};

const pedidoPendenteComMesmoCarrinho = {
    id: 7,
    total_centavos: 10000,
    stripe_sessao_id: "cs_antiga",
    itens_pedido: [{ produto_id: 1, quantidade: 2 }],
};

describe("criarPedido", () => {
    const transacaoFalsa = {
        produto: { updateMany: vi.fn(), update: vi.fn() },
        pedido: {
            create: vi.fn(),
            updateMany: vi.fn(),
            findUnique: vi.fn(),
        },
    };

    beforeEach(() => {
        vi.resetAllMocks();
        process.env.NEXT_PUBLIC_URL = "http://localhost:3000";

        mocks.auth.mockResolvedValue({ userId: "usuario_clerk" });
        mocks.prisma.usuario.findUnique.mockResolvedValue({ id: 10 });
        mocks.prisma.produto.findMany.mockResolvedValue([produtoDoBanco]);
        mocks.prisma.pedido.findMany.mockResolvedValue([]);
        mocks.prisma.pedido.findFirst.mockResolvedValue(null);
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 1 });
        mocks.prisma.$transaction.mockImplementation(
            async (callback: (transacao: typeof transacaoFalsa) => Promise<unknown>) =>
                callback(transacaoFalsa)
        );

        transacaoFalsa.produto.updateMany.mockResolvedValue({ count: 1 });
        transacaoFalsa.produto.update.mockResolvedValue({});
        transacaoFalsa.pedido.create.mockResolvedValue({});
        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 1 });
        transacaoFalsa.pedido.findUnique.mockResolvedValue(null);

        mocks.criarSessaoCheckout.mockResolvedValue({
            id: "cs_test_123",
            url: URL_DA_SESSAO_STRIPE,
        });
    });

    it("cria a sessão do Stripe aceitando somente cartão de crédito", async () => {
        const resultado = await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledTimes(1);
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledWith(
            expect.objectContaining({
                mode: "payment",
                allowed_payment_method_types: ["card"],
            }),
            expect.objectContaining({ idempotencyKey: expect.any(String) })
        );
    });

    it("reserva o estoque e grava o pedido com a sessão criada", async () => {
        await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(transacaoFalsa.produto.updateMany).toHaveBeenCalledWith({
            where: { id: 1, estoque: { gte: 2 } },
            data: { estoque: { decrement: 2 } },
        });
        expect(transacaoFalsa.pedido.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                usuario_id: 10,
                total_centavos: 10000,
                stripe_sessao_id: "cs_test_123",
            }),
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("produtos");
        expect(mocks.updateTag).toHaveBeenCalledWith("produto");
    });

    it("reaproveita a sessão aberta de um pedido pendente com o mesmo carrinho", async () => {
        mocks.prisma.pedido.findMany.mockResolvedValue([pedidoPendenteComMesmoCarrinho]);
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "open",
            url: URL_DA_SESSAO_STRIPE,
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.recuperarSessaoCheckout).toHaveBeenCalledWith("cs_antiga");
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
        expect(transacaoFalsa.produto.updateMany).not.toHaveBeenCalled();
    });

    it("não cria uma segunda cobrança quando a sessão pendente já foi paga", async () => {
        mocks.prisma.pedido.findMany.mockResolvedValue([pedidoPendenteComMesmoCarrinho]);
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "complete",
            payment_status: "paid",
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(resultado).toEqual({ erro: "PAGO" });
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_antiga", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
        expect(transacaoFalsa.produto.updateMany).not.toHaveBeenCalled();
    });

    it("devolve a reserva de uma sessão expirada antes de criar um novo pedido", async () => {
        mocks.prisma.pedido.findMany.mockResolvedValue([pedidoPendenteComMesmoCarrinho]);
        mocks.recuperarSessaoCheckout.mockResolvedValue({ status: "expired" });
        transacaoFalsa.pedido.findUnique.mockResolvedValue({
            id: 7,
            itens_pedido: [{ produto_id: 1, quantidade: 2 }],
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { estoque: { increment: 2 } },
        });
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledTimes(1);
        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
    });

    it("cobra no Stripe e grava o pedido usando o preço com desconto", async () => {
        mocks.prisma.produto.findMany.mockResolvedValue([
            { ...produtoDoBanco, desconto_percentual: 20 },
        ]);

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }]);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                select: expect.objectContaining({ desconto_percentual: true }),
            })
        );
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledWith(
            expect.objectContaining({
                line_items: [
                    expect.objectContaining({
                        quantity: 2,
                        price_data: expect.objectContaining({
                            unit_amount: 3999,
                        }),
                    }),
                ],
            }),
            expect.any(Object)
        );
        expect(transacaoFalsa.pedido.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                total_centavos: 7998,
                itens_pedido: {
                    create: [
                        expect.objectContaining({
                            produto_id: 1,
                            quantidade: 2,
                            preco_unidade: 3999,
                        }),
                    ],
                },
            }),
        });
    });

    it.each([
        [{ id: 1, quantidade: 0 }],
        [{ id: 1, quantidade: -3 }],
        [{ id: 1, quantidade: 1.5 }],
        [{ id: 0, quantidade: 1 }],
        [
            { id: 1, quantidade: 1 },
            { id: 1, quantidade: 2 },
        ],
    ])("recusa itens inválidos ou duplicados antes de consultar produtos", async (...itensInvalidos) => {
        const resultado = await criarPedido(itensInvalidos);

        expect(resultado).toEqual({ erro: "GENERICO" });
        expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });
});
