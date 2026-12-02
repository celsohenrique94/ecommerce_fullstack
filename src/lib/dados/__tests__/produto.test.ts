import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
    prisma: {
        produto: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
        },
    },
}));

vi.mock("next/cache", () => ({
    cacheLife: mocks.cacheLife,
    cacheTag: mocks.cacheTag,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import {
    buscarProdutoPorSlug,
    buscarProdutos,
    buscarProdutosParaAdministracao,
} from "../produto";

describe("consultas de produto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.produto.findMany.mockResolvedValue([]);
        mocks.prisma.produto.findFirst.mockResolvedValue(null);
    });

    it("lista no catálogo público somente produtos ativos", async () => {
        await buscarProdutos();

        expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith({
            where: { ativo: true },
            orderBy: { nome: "asc" },
        });
        expect(mocks.cacheTag).toHaveBeenCalledWith("produtos");
    });

    it("busca o detalhe público somente quando o produto está ativo", async () => {
        await buscarProdutoPorSlug("racao-premium");

        expect(mocks.prisma.produto.findFirst).toHaveBeenCalledWith({
            where: { slug: "racao-premium", ativo: true },
        });
        expect(mocks.cacheTag).toHaveBeenCalledWith("produto");
    });

    it("não devolve produto desativado no detalhe público", async () => {
        const produto = await buscarProdutoPorSlug("produto-desativado");

        expect(produto).toBeNull();
    });

    it("lista também os produtos inativos para a administração reativá-los", async () => {
        await buscarProdutosParaAdministracao();

        expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith({
            orderBy: { nome: "asc" },
        });
        expect(mocks.prisma.produto.findMany).not.toHaveBeenCalledWith(
            expect.objectContaining({ where: { ativo: true } })
        );
    });
});
