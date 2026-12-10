import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    revalidateTag: vi.fn(),
    construirEvento: vi.fn(),
    prisma: {
        pedido: { updateMany: vi.fn() },
        $transaction: vi.fn(),
    },
}));

vi.mock("next/cache", () => ({
    revalidateTag: mocks.revalidateTag,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

vi.mock("@/lib/stripe", () => ({
    stripe: {
        webhooks: {
            constructEvent: mocks.construirEvento,
        },
    },
}));

import { POST } from "../route";

function requisicaoComAssinatura() {
    return new Request("http://localhost/api/webhook/stripe", {
        method: "POST",
        headers: { "stripe-signature": "assinatura_valida" },
        body: "{}",
    });
}

describe("webhook do Stripe", () => {
    const transacaoFalsa = {
        pedido: { updateMany: vi.fn(), findUnique: vi.fn() },
        produto: { update: vi.fn() },
    };

    beforeEach(() => {
        vi.resetAllMocks();
        process.env.STRIPE_WEBHOOK_SECRET = "whsec_teste";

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

    it("confirma o pedido quando a sessão de cartão é concluída e paga", async () => {
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.completed",
            data: { object: { id: "cs_test_123", payment_status: "paid" } },
        });

        const resposta = await POST(requisicaoComAssinatura());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_test_123", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
    });

    it("atualiza o endereço de entrega do pedido com os dados preenchidos no Stripe", async () => {
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.completed",
            data: {
                object: {
                    id: "cs_test_456",
                    payment_status: "paid",
                    collected_information: {
                        shipping_details: {
                            address: {
                                postal_code: "01001-000",
                                city: "São Paulo",
                                state: "sp",
                            },
                        },
                    },
                },
            },
        });

        const resposta = await POST(requisicaoComAssinatura());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_test_456", status: "PENDENTE" },
            data: {
                status: "PAGO",
                cep_entrega: "01001000",
                cidade_entrega: "São Paulo",
                uf_entrega: "SP",
            },
        });
    });

    it("não confirma um pedido quando a sessão concluiu sem pagamento", async () => {
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.completed",
            data: { object: { id: "cs_test_123", payment_status: "unpaid" } },
        });

        await POST(requisicaoComAssinatura());

        expect(mocks.prisma.pedido.updateMany).not.toHaveBeenCalled();
    });

    it("devolve o estoque quando a sessão expira e invalida o cache", async () => {
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.expired",
            data: { object: { id: "cs_test_123" } },
        });

        await POST(requisicaoComAssinatura());

        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { estoque: { increment: 2 } },
        });
        expect(mocks.revalidateTag).toHaveBeenCalledWith("produtos", { expire: 0 });
        expect(mocks.revalidateTag).toHaveBeenCalledWith("produto", { expire: 0 });
    });

    it("não devolve estoque duas vezes quando o evento de expiração se repete", async () => {
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.expired",
            data: { object: { id: "cs_test_123" } },
        });
        transacaoFalsa.pedido.updateMany.mockResolvedValue({ count: 0 });

        await POST(requisicaoComAssinatura());

        expect(transacaoFalsa.produto.update).not.toHaveBeenCalled();
        expect(mocks.revalidateTag).not.toHaveBeenCalled();
    });

    it("recusa a requisição sem assinatura do Stripe", async () => {
        const requisicaoSemAssinatura = new Request(
            "http://localhost/api/webhook/stripe",
            { method: "POST", body: "{}" }
        );

        const resposta = await POST(requisicaoSemAssinatura);

        expect(resposta.status).toBe(400);
        expect(mocks.construirEvento).not.toHaveBeenCalled();
    });

    it("retorna status 500 controlado quando o banco falha para o Stripe reenviar o evento", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.construirEvento.mockReturnValue({
            type: "checkout.session.completed",
            data: { object: { id: "cs_test_123", payment_status: "paid" } },
        });
        mocks.prisma.pedido.updateMany.mockRejectedValue(new Error("db indisponível"));

        const resposta = await POST(requisicaoComAssinatura());

        expect(resposta.status).toBe(500);
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("retorna status 500 e registra erro quando STRIPE_WEBHOOK_SECRET não está configurado", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        delete process.env.STRIPE_WEBHOOK_SECRET;

        const resposta = await POST(requisicaoComAssinatura());

        expect(resposta.status).toBe(500);
        expect(mocks.construirEvento).not.toHaveBeenCalled();
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
