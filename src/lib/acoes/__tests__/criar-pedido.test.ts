import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    updateTag: vi.fn(),
    prisma: {
        usuario: { findUnique: vi.fn() },
        produto: { findMany: vi.fn() },
        cupom: { findUnique: vi.fn() },
        pedido: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            updateMany: vi.fn(),
        },
        $transaction: vi.fn(),
    },
    criarSessaoCheckout: vi.fn(),
    recuperarSessaoCheckout: vi.fn(),
    expirarSessaoCheckout: vi.fn(),
    criarCupomStripe: vi.fn(),
    consultarFretePorCep: vi.fn(),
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
        coupons: {
            create: mocks.criarCupomStripe,
        },
        checkout: {
            sessions: {
                create: mocks.criarSessaoCheckout,
                retrieve: mocks.recuperarSessaoCheckout,
                expire: mocks.expirarSessaoCheckout,
            },
        },
    },
}));

vi.mock("../frete", () => ({
    consultarFretePorCep: mocks.consultarFretePorCep,
}));

import { criarPedido } from "../pedidos";

const URL_DA_SESSAO_STRIPE = "https://checkout.stripe.com/c/pay/cs_test_123";
const CEP_VALIDO = "83005000";

const freteSul = {
    sucesso: true as const,
    dados: {
        cep: CEP_VALIDO,
        cidade: "São José dos Pinhais",
        uf: "PR",
        regiao: "Sul" as const,
        prazoTexto: "2 a 3 dias úteis",
        freteBaseCentavos: 1000,
    },
};

const produtoDoBanco = {
    id: 1,
    nome: "Racao Premium",
    preco_centavos: 5000,
    desconto_percentual: 0,
    estoque: 10,
};

const pedidoPendenteComMesmoCarrinho = {
    id: 7,
    total_centavos: 11000,
    frete_centavos: 1000,
    cep_entrega: CEP_VALIDO,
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
        mocks.consultarFretePorCep.mockResolvedValue(freteSul);
        mocks.prisma.pedido.findMany.mockResolvedValue([]);
        mocks.prisma.pedido.findFirst.mockResolvedValue(null);
        mocks.prisma.pedido.findUnique.mockResolvedValue(null);
        mocks.prisma.pedido.updateMany.mockResolvedValue({ count: 1 });
        mocks.criarCupomStripe.mockResolvedValue({ id: "cpn_stripe_123" });
        mocks.expirarSessaoCheckout.mockResolvedValue({});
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
        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledTimes(1);
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledWith(
            expect.objectContaining({
                mode: "payment",
                allowed_payment_method_types: ["card"],
                shipping_address_collection: { allowed_countries: ["BR"] },
                shipping_options: [
                    {
                        shipping_rate_data: {
                            type: "fixed_amount",
                            fixed_amount: { amount: 1000, currency: "brl" },
                            display_name:
                                "Frete Sul (São José dos Pinhais - PR) — 2 a 3 dias úteis",
                        },
                    },
                ],
            }),
            expect.objectContaining({ idempotencyKey: expect.any(String) })
        );
    });

    it("reserva o estoque e grava o pedido com a sessão criada e o frete", async () => {
        await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

        expect(transacaoFalsa.produto.updateMany).toHaveBeenCalledWith({
            where: { id: 1, estoque: { gte: 2 } },
            data: { estoque: { decrement: 2 } },
        });
        expect(transacaoFalsa.pedido.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                usuario_id: 10,
                total_centavos: 11000,
                frete_centavos: 1000,
                cep_entrega: CEP_VALIDO,
                cidade_entrega: "São José dos Pinhais",
                uf_entrega: "PR",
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

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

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

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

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

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

        expect(transacaoFalsa.produto.update).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { estoque: { increment: 2 } },
        });
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledTimes(1);
        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
    });

    it("cobra no Stripe e grava o pedido usando o preço com desconto somado ao frete", async () => {
        mocks.prisma.produto.findMany.mockResolvedValue([
            { ...produtoDoBanco, desconto_percentual: 20 },
        ]);

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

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
                total_centavos: 8998,
                frete_centavos: 1000,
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

    it("zera o frete no Stripe e no banco quando o subtotal atinge R$ 200,00", async () => {
        mocks.prisma.produto.findMany.mockResolvedValue([
            { ...produtoDoBanco, preco_centavos: 20000 },
        ]);

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledWith(
            expect.objectContaining({
                shipping_options: [
                    {
                        shipping_rate_data: {
                            type: "fixed_amount",
                            fixed_amount: { amount: 0, currency: "brl" },
                            display_name: "Frete grátis (São José dos Pinhais - PR)",
                        },
                    },
                ],
            }),
            expect.any(Object)
        );
        expect(transacaoFalsa.pedido.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                total_centavos: 20000,
                frete_centavos: 0,
            }),
        });
    });

    it("retorna CEP_INVALIDO quando o CEP não passa na consulta de frete", async () => {
        mocks.consultarFretePorCep.mockResolvedValue({
            sucesso: false,
            codigo: "CEP_INVALIDO",
            erro: "Informe um CEP válido com 8 dígitos.",
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], "123");

        expect(resultado).toEqual({ erro: "CEP_INVALIDO" });
        expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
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
        const resultado = await criarPedido(itensInvalidos, CEP_VALIDO);

        expect(resultado).toEqual({ erro: "GENERICO" });
        expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("aplica cupom válido no Stripe e recalcula frete grátis após o desconto do cupom", async () => {
        // Subtotal R$ 210,00 com cupom 10% = R$ 189,00 (< R$ 200,00) -> cobra frete Sul R$ 10,00 -> Total R$ 199,00
        mocks.prisma.produto.findMany.mockResolvedValue([
            { ...produtoDoBanco, preco_centavos: 21000 },
        ]);
        mocks.prisma.cupom.findUnique.mockResolvedValue({
            id: 5,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 10000,
            valido_ate: null,
            ativo: true,
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, "pet10");

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.criarCupomStripe).toHaveBeenCalledWith(
            expect.objectContaining({
                amount_off: 2100,
                currency: "brl",
                duration: "once",
            }),
            expect.objectContaining({ idempotencyKey: expect.stringMatching(/^cupom-/) })
        );
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledWith(
            expect.objectContaining({
                discounts: [{ coupon: "cpn_stripe_123" }],
                shipping_options: [
                    expect.objectContaining({
                        shipping_rate_data: expect.objectContaining({
                            fixed_amount: { amount: 1000, currency: "brl" },
                        }),
                    }),
                ],
            }),
            expect.any(Object)
        );
        expect(transacaoFalsa.pedido.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                total_centavos: 19900,
                frete_centavos: 1000,
                desconto_cupom_centavos: 2100,
                cupom_id: 5,
                codigo_cupom: "PET10",
            }),
        });
    });

    it("recusa cupom já utilizado anteriormente pelo mesmo cliente", async () => {
        mocks.prisma.cupom.findUnique.mockResolvedValue({
            id: 5,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        mocks.prisma.pedido.findFirst.mockResolvedValueOnce({ id: 99 });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, "PET10");

        expect(resultado).toEqual({ erro: "CUPOM_JA_UTILIZADO" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("retorna CUPOM_JA_UTILIZADO em caso de colisão concorrente P2002", async () => {
        mocks.prisma.cupom.findUnique.mockResolvedValue({
            id: 5,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        transacaoFalsa.pedido.create.mockRejectedValue({ code: "P2002" });
        mocks.prisma.pedido.findUnique.mockResolvedValue(null);

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, "PET10");

        expect(resultado).toEqual({ erro: "CUPOM_JA_UTILIZADO" });
    });

    it("retorna GENERICO sem lançar exceção quando o banco falha antes do checkout", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.produto.findMany.mockRejectedValue(new Error("connection refused"));

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ erro: "GENERICO" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("retorna GENERICO quando o banco cai durante a transação", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.$transaction.mockRejectedValue(new Error("db caiu na transação"));
        mocks.prisma.pedido.findUnique.mockRejectedValue(new Error("db ainda fora"));

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ erro: "GENERICO" });
        consoleError.mockRestore();
    });

    it("reaproveita pedido pendente aberto mesmo quando o estoque atual no banco está zerado", async () => {
        mocks.prisma.produto.findMany.mockResolvedValue([{ ...produtoDoBanco, estoque: 0 }]);
        mocks.prisma.pedido.findMany.mockResolvedValue([pedidoPendenteComMesmoCarrinho]);
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "open",
            url: "https://checkout.stripe.com/c/pay/cs_antiga",
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

        expect(resultado).toEqual({ url: "https://checkout.stripe.com/c/pay/cs_antiga" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("libera cupom preso em pedido pendente expirado de outro carrinho antes de criar o novo pedido", async () => {
        mocks.prisma.cupom.findUnique.mockResolvedValue({
            id: 5,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        mocks.prisma.pedido.findFirst
            .mockResolvedValueOnce({
                id: 88,
                status: "PENDENTE",
                stripe_sessao_id: "cs_cupom_expirado",
            })
            .mockResolvedValueOnce({ id: 88 });
        mocks.recuperarSessaoCheckout.mockResolvedValue({ status: "expired" });
        transacaoFalsa.pedido.findUnique.mockResolvedValue({
            id: 88,
            itens_pedido: [{ produto_id: 1, quantidade: 1 }],
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, "PET10");

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
        expect(mocks.recuperarSessaoCheckout).toHaveBeenCalledWith("cs_cupom_expirado");
        expect(mocks.criarSessaoCheckout).toHaveBeenCalledTimes(1);
    });

    it("pede login quando o cliente não está autenticado", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ erro: "NAO_AUTENTICADO" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it.each([
        { codigo: "CEP_NAO_ENCONTRADO", erroEsperado: "CEP_NAO_ENCONTRADO" },
        { codigo: "INDISPONIVEL", erroEsperado: "FRETE_INDISPONIVEL" },
    ])("retorna $erroEsperado quando a consulta de frete responde $codigo", async ({ codigo, erroEsperado }) => {
        mocks.consultarFretePorCep.mockResolvedValue({ sucesso: false, codigo, erro: "" });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ erro: erroEsperado });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("recusa o carrinho quando um dos produtos foi desativado", async () => {
        const resultado = await criarPedido(
            [
                { id: 1, quantidade: 1 },
                { id: 2, quantidade: 1 },
            ],
            CEP_VALIDO
        );

        expect(resultado).toEqual({ erro: "PRODUTO_INDISPONIVEL" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("avisa a falta de estoque sem abrir o pagamento", async () => {
        const resultado = await criarPedido([{ id: 1, quantidade: 11 }], CEP_VALIDO);

        expect(resultado).toEqual({ erro: "ESTOQUE", produto: "Racao Premium" });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it.each([
        { situacao: "não existe", codigo: "PET10", cupom: null, erroEsperado: "CUPOM_INVALIDO" },
        { situacao: "tem código malformado", codigo: "a!", cupom: {}, erroEsperado: "CUPOM_INVALIDO" },
        { situacao: "está inativo", codigo: "PET10", cupom: { ativo: false }, erroEsperado: "CUPOM_INVALIDO" },
        {
            situacao: "está vencido",
            codigo: "PET10",
            cupom: { valido_ate: new Date("2020-01-01T00:00:00Z") },
            erroEsperado: "CUPOM_EXPIRADO",
        },
        {
            situacao: "exige um valor maior que o do carrinho",
            codigo: "PET10",
            cupom: { valor_minimo_centavos: 5001 },
            erroEsperado: "CUPOM_VALOR_MINIMO",
        },
    ])("recusa o cupom que $situacao", async ({ codigo, cupom, erroEsperado }) => {
        mocks.prisma.cupom.findUnique.mockResolvedValue(
            cupom && {
                id: 5,
                codigo: "PET10",
                desconto_percentual: 10,
                valor_minimo_centavos: 0,
                valido_ate: null,
                ativo: true,
                ...cupom,
            }
        );

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, codigo);

        expect(resultado).toEqual({ erro: erroEsperado });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("usa o estoque devolvido pela reserva expirada para aceitar o novo pedido", async () => {
        mocks.prisma.produto.findMany
            .mockResolvedValueOnce([{ ...produtoDoBanco, estoque: 0 }])
            .mockResolvedValueOnce([{ ...produtoDoBanco, estoque: 2 }]);
        mocks.prisma.pedido.findMany.mockResolvedValue([pedidoPendenteComMesmoCarrinho]);
        mocks.recuperarSessaoCheckout.mockResolvedValue({ status: "expired" });
        transacaoFalsa.pedido.findUnique.mockResolvedValue(pedidoPendenteComMesmoCarrinho);

        const resultado = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
    });

    it("confirma o pagamento do pedido que já usou o cupom e recusa o novo uso", async () => {
        mocks.prisma.cupom.findUnique.mockResolvedValue({
            id: 5,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        mocks.prisma.pedido.findFirst.mockResolvedValueOnce({
            id: 88,
            status: "PENDENTE",
            stripe_sessao_id: "cs_cupom_pago",
        });
        mocks.recuperarSessaoCheckout.mockResolvedValue({
            status: "complete",
            payment_status: "paid",
        });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO, "PET10");

        expect(resultado).toEqual({ erro: "CUPOM_JA_UTILIZADO" });
        expect(mocks.prisma.pedido.updateMany).toHaveBeenCalledWith({
            where: { stripe_sessao_id: "cs_cupom_pago", status: "PENDENTE" },
            data: { status: "PAGO" },
        });
        expect(mocks.criarSessaoCheckout).not.toHaveBeenCalled();
    });

    it("entrega o mesmo link no clique duplo, quando o pedido da sessão já foi gravado", async () => {
        transacaoFalsa.pedido.create.mockRejectedValue({ code: "P2002" });
        mocks.prisma.pedido.findUnique.mockResolvedValue({ id: 50 });

        const resultado = await criarPedido([{ id: 1, quantidade: 1 }], CEP_VALIDO);

        expect(resultado).toEqual({ url: URL_DA_SESSAO_STRIPE });
    });

    it("baixa o estoque na ordem dos ids, para duas compras simultâneas não se travarem", async () => {
        mocks.prisma.produto.findMany.mockResolvedValue([
            { ...produtoDoBanco, id: 2 },
            produtoDoBanco,
        ]);

        await criarPedido(
            [
                { id: 2, quantidade: 1 },
                { id: 1, quantidade: 3 },
            ],
            CEP_VALIDO
        );

        const idsNaOrdemDaBaixa = transacaoFalsa.produto.updateMany.mock.calls.map(
            ([{ where }]) => where.id
        );
        expect(idsNaOrdemDaBaixa).toEqual([1, 2]);
    });

    describe("nova tentativa depois de falhar a reserva de estoque", () => {
        const INICIO_DA_PRIMEIRA_TENTATIVA = new Date("2026-12-15T12:00:01Z");

        // Imita a idempotência do Stripe: repetir a chave com os mesmos dados devolve
        // a resposta original; com dados diferentes, a requisição é recusada.
        function simularStripeComIdempotencia() {
            const respostasPorChave = new Map<string, { dados: string; sessao: { id: string; url: string } }>();
            const sessoesExpiradas = new Set<string>();

            mocks.criarSessaoCheckout.mockImplementation(
                async (dados: unknown, opcoes: { idempotencyKey: string }) => {
                    const dadosEnviados = JSON.stringify(dados);
                    const respostaAnterior = respostasPorChave.get(opcoes.idempotencyKey);

                    if (respostaAnterior) {
                        if (respostaAnterior.dados !== dadosEnviados) {
                            throw new Error("StripeIdempotencyError");
                        }
                        return respostaAnterior.sessao;
                    }

                    const id = `cs_${respostasPorChave.size + 1}`;
                    const sessao = { id, url: `https://checkout.stripe.com/${id}` };
                    respostasPorChave.set(opcoes.idempotencyKey, { dados: dadosEnviados, sessao });
                    return sessao;
                }
            );
            mocks.expirarSessaoCheckout.mockImplementation(async (id: string) => {
                sessoesExpiradas.add(id);
            });

            return { sessoesExpiradas };
        }

        beforeEach(() => {
            vi.useFakeTimers({ toFake: ["Date"], now: INICIO_DA_PRIMEIRA_TENTATIVA });
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        it.each([
            { momento: "dentro da mesma janela de 10 segundos", segundosDepois: 5 },
            { momento: "depois da janela de 10 segundos", segundosDepois: 30 },
        ])("entrega um link de pagamento válido $momento", async ({ segundosDepois }) => {
            const { sessoesExpiradas } = simularStripeComIdempotencia();

            transacaoFalsa.produto.updateMany.mockResolvedValueOnce({ count: 0 });
            const primeiraTentativa = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);
            expect(primeiraTentativa).toEqual({ erro: "ESTOQUE", produto: "Racao Premium" });

            vi.setSystemTime(INICIO_DA_PRIMEIRA_TENTATIVA.getTime() + segundosDepois * 1000);
            const segundaTentativa = await criarPedido([{ id: 1, quantidade: 2 }], CEP_VALIDO);

            expect(segundaTentativa).toEqual({ url: expect.any(String) });
            const sessaoDoPedido =
                transacaoFalsa.pedido.create.mock.calls[0][0].data.stripe_sessao_id;
            expect(sessoesExpiradas).not.toContain(sessaoDoPedido);
        });
    });
});
