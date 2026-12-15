import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    usuarioPossuiPermissaoDeAdmin: vi.fn(),
    prisma: {
        pedido: {
            aggregate: vi.fn(),
            count: vi.fn(),
            findMany: vi.fn(),
        },
        produto: {
            findMany: vi.fn(),
        },
    },
}));

vi.mock("@/lib/acoes/verificar-admin", () => ({
    usuarioPossuiPermissaoDeAdmin: mocks.usuarioPossuiPermissaoDeAdmin,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import {
    buscarPedidosParaAdministracao,
    buscarResumoAdministracao,
} from "../admin-pedidos";

describe("dados administrativos de pedidos", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(true);
    });

    it("consolida faturamento total, últimos 30 dias, entregas pendentes e estoque baixo", async () => {
        mocks.prisma.pedido.aggregate
            .mockResolvedValueOnce({
                _sum: { total_centavos: 125000 },
                _count: { _all: 5 },
            })
            .mockResolvedValueOnce({
                _sum: { total_centavos: 45000 },
                _count: { _all: 2 },
            });
        mocks.prisma.pedido.count.mockResolvedValue(3);
        mocks.prisma.produto.findMany.mockResolvedValue([
            { id: 1, nome: "Antipulgas", estoque: 0 },
            { id: 2, nome: "Ração 10kg", estoque: 4 },
        ]);

        const resumo = await buscarResumoAdministracao();

        expect(resumo).toEqual({
            faturamentoTotalCentavos: 125000,
            totalPedidosPagos: 5,
            faturamentoUltimos30DiasCentavos: 45000,
            pedidosPagosUltimos30Dias: 2,
            pedidosAguardandoEntrega: 3,
            produtosEstoqueBaixo: [
                { id: 1, nome: "Antipulgas", estoque: 0 },
                { id: 2, nome: "Ração 10kg", estoque: 4 },
            ],
        });
        expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith({
            where: { ativo: true, estoque: { lte: 5 } },
            select: { id: true, nome: true, estoque: true },
            orderBy: [{ estoque: "asc" }, { nome: "asc" }],
        });
    });

    it("serializa pedidos administrativos com cliente, entrega e itens", async () => {
        const criadoEm = new Date("2026-12-08T15:00:00.000Z");
        mocks.prisma.pedido.findMany.mockResolvedValue([
            {
                id: 12,
                status: "PAGO",
                status_entrega: "EM_SEPARACAO",
                total_centavos: 19900,
                frete_centavos: 1000,
                desconto_cupom_centavos: 2100,
                codigo_cupom: "PET10",
                cep_entrega: "83005000",
                cidade_entrega: "São José dos Pinhais",
                uf_entrega: "PR",
                criado_em: criadoEm,
                usuario: { nome: "Maria Silva", email: "maria@exemplo.com" },
                itens_pedido: [
                    {
                        produto_id: 3,
                        quantidade: 2,
                        preco_unidade: 10500,
                        produto: { nome: "Ração Premium" },
                    },
                ],
            },
        ]);

        const pedidos = await buscarPedidosParaAdministracao();

        expect(pedidos).toEqual([
            {
                id: 12,
                status: "PAGO",
                statusEntrega: "EM_SEPARACAO",
                totalCentavos: 19900,
                freteCentavos: 1000,
                descontoCupomCentavos: 2100,
                codigoCupom: "PET10",
                cepEntrega: "83005000",
                cidadeEntrega: "São José dos Pinhais",
                ufEntrega: "PR",
                criadoEmIso: criadoEm.toISOString(),
                clienteNome: "Maria Silva",
                clienteEmail: "maria@exemplo.com",
                itens: [
                    {
                        produtoId: 3,
                        nomeProduto: "Ração Premium",
                        quantidade: 2,
                        precoUnidadeCentavos: 10500,
                    },
                ],
            },
        ]);
    });

    it("bloqueia acesso aos dados administrativos quando o usuário não é administrador", async () => {
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(false);

        await expect(buscarResumoAdministracao()).rejects.toThrow("Acesso negado.");
        await expect(buscarPedidosParaAdministracao()).rejects.toThrow("Acesso negado.");
        expect(mocks.prisma.pedido.aggregate).not.toHaveBeenCalled();
        expect(mocks.prisma.pedido.findMany).not.toHaveBeenCalled();
    });
});
