import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
    categoriaFindMany: vi.fn(),
}));

vi.mock("next/cache", () => ({
    cacheLife: mocks.cacheLife,
    cacheTag: mocks.cacheTag,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        categoria: {
            findMany: mocks.categoriaFindMany,
        },
    },
}));

import { buscarCategorias } from "../categoria";

describe("buscarCategorias", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.categoriaFindMany.mockResolvedValue([]);
    });

    it("lista as categorias em ordem alfabética", async () => {
        await buscarCategorias();

        expect(mocks.categoriaFindMany).toHaveBeenCalledWith({
            orderBy: { nome: "asc" },
        });
    });

    it("marca o cache de categorias pelo período configurado", async () => {
        await buscarCategorias();

        expect(mocks.cacheLife).toHaveBeenCalledWith("hours");
        expect(mocks.cacheTag).toHaveBeenCalledWith("categorias");
    });

    it("devolve as categorias encontradas no banco", async () => {
        const categoriasEsperadas = [{ id: 1, nome: "Rações", slug: "racoes" }];
        mocks.categoriaFindMany.mockResolvedValue(categoriasEsperadas);

        const categorias = await buscarCategorias();

        expect(categorias).toEqual(categoriasEsperadas);
    });
});
