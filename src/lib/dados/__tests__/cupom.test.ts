import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
    prisma: {
        cupom: {
            findMany: vi.fn(),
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
    buscarCuponsAtivosParaBanner,
    buscarCuponsParaAdministracao,
} from "../cupom";

describe("dados de cupom", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.cupom.findMany.mockResolvedValue([]);
    });

    it("busca todos os cupons ordenados por código para administração", async () => {
        const cupons = [{ id: 1, codigo: "PET10", desconto_percentual: 10, ativo: true }];
        mocks.prisma.cupom.findMany.mockResolvedValue(cupons);

        const resultado = await buscarCuponsParaAdministracao();

        expect(mocks.cacheLife).toHaveBeenCalledWith("hours");
        expect(mocks.cacheTag).toHaveBeenCalledWith("cupons");
        expect(mocks.prisma.cupom.findMany).toHaveBeenCalledWith({
            orderBy: { codigo: "asc" },
        });
        expect(resultado).toEqual(cupons);
    });

    it("busca apenas cupons ativos dentro da validade ordenados por maior desconto para os banners", async () => {
        const cuponsAtivos = [
            { id: 2, codigo: "PET20", desconto_percentual: 20, valor_minimo_centavos: 10000 },
            { id: 1, codigo: "PET10", desconto_percentual: 10, valor_minimo_centavos: 0 },
        ];
        mocks.prisma.cupom.findMany.mockResolvedValue(cuponsAtivos);

        const resultado = await buscarCuponsAtivosParaBanner();

        expect(mocks.cacheLife).toHaveBeenCalledWith("minutes");
        expect(mocks.cacheTag).toHaveBeenCalledWith("cupons");
        expect(mocks.prisma.cupom.findMany).toHaveBeenCalledWith({
            where: {
                ativo: true,
                OR: [{ valido_ate: null }, { valido_ate: { gte: expect.any(Date) } }],
            },
            select: {
                id: true,
                codigo: true,
                desconto_percentual: true,
                valor_minimo_centavos: true,
            },
            orderBy: [{ desconto_percentual: "desc" }, { id: "desc" }],
        });
        expect(resultado).toEqual(cuponsAtivos);
    });
});
