import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    produtoFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        produto: {
            findMany: mocks.produtoFindMany,
        },
    },
}));

import { buscarProdutosPorId } from "../produtos";

describe("buscarProdutosPorId", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.produtoFindMany.mockResolvedValue([]);
    });

    it("busca no banco os produtos dos IDs informados", async () => {
        const produtosEsperados = [{ id: 2, nome: "Ração" }];
        mocks.produtoFindMany.mockResolvedValue(produtosEsperados);

        const produtos = await buscarProdutosPorId([2, 5]);

        expect(mocks.produtoFindMany).toHaveBeenCalledWith({
            where: { id: { in: [2, 5] }, ativo: true },
        });
        expect(produtos).toEqual(produtosEsperados);
    });

    it("consulta com lista vazia quando nenhum ID é informado", async () => {
        await buscarProdutosPorId([]);

        expect(mocks.produtoFindMany).toHaveBeenCalledWith({
            where: { id: { in: [] }, ativo: true },
        });
    });
});
