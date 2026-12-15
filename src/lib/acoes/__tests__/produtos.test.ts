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

    it("busca no banco apenas IDs inteiros positivos deduplicados", async () => {
        const produtosEsperados = [{ id: 2, nome: "Ração" }];
        mocks.produtoFindMany.mockResolvedValue(produtosEsperados);

        const produtos = await buscarProdutosPorId([2, 5, 2, -1, 0, Number.NaN, 1.5]);

        expect(mocks.produtoFindMany).toHaveBeenCalledWith({
            where: { id: { in: [2, 5] }, ativo: true },
        });
        expect(produtos).toEqual(produtosEsperados);
    });

    it("retorna lista vazia sem consultar o banco quando nenhum ID válido é informado", async () => {
        const produtos = await buscarProdutosPorId([]);

        expect(produtos).toEqual([]);
        expect(mocks.produtoFindMany).not.toHaveBeenCalled();
    });

    it("avisa a falha do banco, para o carrinho não tratar os produtos como removidos", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.produtoFindMany.mockRejectedValue(new Error("db offline"));

        await expect(buscarProdutosPorId([1])).rejects.toThrow("db offline");

        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
