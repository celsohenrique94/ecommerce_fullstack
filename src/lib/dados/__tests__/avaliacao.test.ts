import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
    prisma: {
        avaliacao: {
            findMany: vi.fn(),
            aggregate: vi.fn(),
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

import { buscarAvaliacoesDoProduto } from "../avaliacao";

describe("buscarAvaliacoesDoProduto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.avaliacao.findMany.mockResolvedValue([]);
        mocks.prisma.avaliacao.aggregate.mockResolvedValue({
            _avg: { nota: null },
            _count: { _all: 0 },
        });
    });

    it("retorna lista, média e quantidade, sem expor o nome completo, quando a consulta funciona", async () => {
        const dataCriacao = new Date("2026-12-01T12:00:00Z");
        mocks.prisma.avaliacao.findMany.mockResolvedValue([
            {
                id: 1,
                nota: 5,
                comentario: "Ótimo",
                criado_em: dataCriacao,
                usuario: { nome: "Maria Silva" },
            },
        ]);
        mocks.prisma.avaliacao.aggregate.mockResolvedValue({
            _avg: { nota: 4.5 },
            _count: { _all: 2 },
        });

        const resultado = await buscarAvaliacoesDoProduto(10);

        expect(mocks.cacheTag).toHaveBeenCalledWith("avaliacoes-produto-10");
        expect(resultado).toEqual({
            sucesso: true,
            avaliacoes: [
                {
                    id: 1,
                    nota: 5,
                    comentario: "Ótimo",
                    criadoEm: dataCriacao,
                    nomeAutor: "M**** S****",
                },
            ],
            mediaDasNotas: 4.5,
            totalDeAvaliacoes: 2,
        });
    });

    it("retorna falha segura quando o banco der erro", async () => {
        mocks.prisma.avaliacao.findMany.mockRejectedValue(new Error("db fora"));
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        const resultado = await buscarAvaliacoesDoProduto(10);

        expect(resultado).toEqual({
            sucesso: false,
            mensagem: "Não foi possível carregar as avaliações agora.",
        });
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
