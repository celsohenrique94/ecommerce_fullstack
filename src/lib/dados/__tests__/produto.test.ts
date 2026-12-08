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
    buscarProdutosEmDestaque,
    buscarProdutosParaAdministracao,
    buscarProdutosRelacionados,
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

    it("busca produtos em destaque priorizando maior desconto e completando até 8 por maior estoque", async () => {
        const promocoes = [
            { id: 1, nome: "Aquário", desconto_percentual: 20, estoque: 3 },
            { id: 2, nome: "Ração", desconto_percentual: 10, estoque: 5 },
        ];
        const complementares = [
            { id: 3, nome: "Coleira", desconto_percentual: 0, estoque: 30 },
            { id: 4, nome: "Brinquedo", desconto_percentual: 0, estoque: 20 },
            { id: 5, nome: "Areia", desconto_percentual: 0, estoque: 15 },
            { id: 6, nome: "Petisco", desconto_percentual: 0, estoque: 10 },
            { id: 7, nome: "Shampoo", desconto_percentual: 0, estoque: 8 },
            { id: 8, nome: "Cama", desconto_percentual: 0, estoque: 6 },
        ];

        mocks.prisma.produto.findMany
            .mockResolvedValueOnce(promocoes)
            .mockResolvedValueOnce(complementares);

        const resultado = await buscarProdutosEmDestaque();

        expect(mocks.cacheTag).toHaveBeenCalledWith("produtos");
        expect(mocks.prisma.produto.findMany).toHaveBeenNthCalledWith(1, {
            where: {
                ativo: true,
                estoque: { gt: 0 },
                desconto_percentual: { gt: 0 },
            },
            orderBy: [
                { desconto_percentual: "desc" },
                { criado_em: "desc" },
            ],
            take: 8,
        });
        expect(mocks.prisma.produto.findMany).toHaveBeenNthCalledWith(2, {
            where: {
                ativo: true,
                estoque: { gt: 0 },
                desconto_percentual: 0,
            },
            orderBy: [
                { estoque: "desc" },
                { criado_em: "desc" },
            ],
            take: 6,
        });
        expect(resultado).toEqual([...promocoes, ...complementares]);
    });

    it("não consulta complemento quando já existem 8 produtos em promoção", async () => {
        const oitoPromocoes = Array.from({ length: 8 }, (_, indice) => ({
            id: indice + 1,
            desconto_percentual: 20 - indice,
            estoque: 5,
        }));
        mocks.prisma.produto.findMany.mockResolvedValueOnce(oitoPromocoes);

        const resultado = await buscarProdutosEmDestaque();

        expect(mocks.prisma.produto.findMany).toHaveBeenCalledTimes(1);
        expect(resultado).toEqual(oitoPromocoes);
    });

    it("busca relacionados priorizando a mesma categoria e completando até 4 com outros produtos da loja", async () => {
        const mesmaCategoria = [
            { id: 2, nome: "Aquário 40L" },
            { id: 3, nome: "Filtro Interno" },
        ];
        const complementares = [
            { id: 4, nome: "Ração Cães" },
            { id: 5, nome: "Coleira" },
        ];

        mocks.prisma.produto.findMany
            .mockResolvedValueOnce(mesmaCategoria)
            .mockResolvedValueOnce(complementares);

        const resultado = await buscarProdutosRelacionados(7, 1);

        expect(mocks.prisma.produto.findMany).toHaveBeenNthCalledWith(1, {
            where: {
                ativo: true,
                estoque: { gt: 0 },
                categoria_id: 7,
                id: { not: 1 },
            },
            orderBy: [
                { desconto_percentual: "desc" },
                { estoque: "desc" },
                { criado_em: "desc" },
            ],
            take: 4,
        });
        expect(mocks.prisma.produto.findMany).toHaveBeenNthCalledWith(2, {
            where: {
                ativo: true,
                estoque: { gt: 0 },
                id: { notIn: [1, 2, 3] },
            },
            orderBy: [
                { desconto_percentual: "desc" },
                { estoque: "desc" },
                { criado_em: "desc" },
            ],
            take: 2,
        });
        expect(resultado).toEqual([...mesmaCategoria, ...complementares]);
    });

    it("não consulta complemento quando a própria categoria já retorna 4 relacionados", async () => {
        const quatroDaCategoria = [
            { id: 2 },
            { id: 3 },
            { id: 4 },
            { id: 5 },
        ];
        mocks.prisma.produto.findMany.mockResolvedValueOnce(quatroDaCategoria);

        const resultado = await buscarProdutosRelacionados(7, 1);

        expect(mocks.prisma.produto.findMany).toHaveBeenCalledTimes(1);
        expect(resultado).toEqual(quatroDaCategoria);
    });
});
