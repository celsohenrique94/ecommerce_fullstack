import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    connection: vi.fn(),
    updateTag: vi.fn(),
    prisma: {
        usuario: { findUnique: vi.fn() },
        pedido: { findFirst: vi.fn() },
        avaliacao: { create: vi.fn() },
    },
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("next/cache", () => ({
    updateTag: mocks.updateTag,
}));

vi.mock("next/server", () => ({
    connection: mocks.connection,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import { buscarPedidoElegivelParaAvaliacao, criarAvaliacao } from "../avaliacao";

describe("avaliacao - regras de elegibilidade e criação", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-06T12:00:00Z"));

        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.prisma.usuario.findUnique.mockResolvedValue({ id: 10 });
        mocks.prisma.pedido.findFirst.mockResolvedValue({ id: 77 });
        mocks.prisma.avaliacao.create.mockResolvedValue({ id: 1 });
    });

    it("retorna null ao verificar elegibilidade sem login", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const pedidoElegivel = await buscarPedidoElegivelParaAvaliacao(5);

        expect(pedidoElegivel).toBeNull();
        expect(mocks.prisma.usuario.findUnique).not.toHaveBeenCalled();
    });

    it("verifica elegibilidade apenas para pedidos pagos dentro de 7 dias e não avaliados", async () => {
        await buscarPedidoElegivelParaAvaliacao(5);

        expect(mocks.prisma.pedido.findFirst).toHaveBeenCalledWith({
            where: {
                usuario_id: 10,
                status: "PAGO",
                criado_em: { gte: new Date("2026-11-29T12:00:00.000Z") },
                itens_pedido: { some: { produto_id: 5 } },
                avaliacoes: { none: { produto_id: 5 } },
            },
            orderBy: { criado_em: "desc" },
            select: { id: true },
        });
    });

    it("bloqueia criação sem login", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const resultado = await criarAvaliacao({ produtoId: 5, nota: 4, comentario: "" });

        expect(resultado).toEqual({ sucesso: false, erro: "Faça login para avaliar este produto." });
        expect(mocks.prisma.avaliacao.create).not.toHaveBeenCalled();
    });

    it("bloqueia criação sem nota válida", async () => {
        const resultado = await criarAvaliacao({ produtoId: 5, nota: 0, comentario: "bom" });

        expect(resultado).toEqual({ sucesso: false, erro: "Selecione uma nota de 1 a 5." });
        expect(mocks.prisma.avaliacao.create).not.toHaveBeenCalled();
    });

    it("retorna erro amigável sem lançar exceção quando comentario não é texto", async () => {
        const resultado = await criarAvaliacao({
            produtoId: 5,
            nota: 5,
            comentario: null as unknown as string,
        });

        expect(resultado).toEqual({ sucesso: false, erro: "Dados da avaliação inválidos." });
        expect(mocks.prisma.avaliacao.create).not.toHaveBeenCalled();
    });

    it("bloqueia quando não existe compra elegível (inclui fora de 7 dias/não paga/não avaliada)", async () => {
        mocks.prisma.pedido.findFirst.mockResolvedValue(null);

        const resultado = await criarAvaliacao({ produtoId: 5, nota: 5, comentario: "" });

        expect(resultado.sucesso).toBe(false);
        expect(mocks.prisma.avaliacao.create).not.toHaveBeenCalled();
    });

    it("cria avaliação com nota e sem comentário (comentário opcional)", async () => {
        const resultado = await criarAvaliacao({ produtoId: 5, nota: 5, comentario: "   " });

        expect(resultado).toEqual({ sucesso: true });
        expect(mocks.prisma.avaliacao.create).toHaveBeenCalledWith({
            data: {
                nota: 5,
                comentario: null,
                usuario_id: 10,
                produto_id: 5,
                pedido_id: 77,
            },
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("avaliacoes-produto-5");
    });

    it("cria avaliação com nota e comentário", async () => {
        const resultado = await criarAvaliacao({ produtoId: 5, nota: 4, comentario: "  Gostei  " });

        expect(resultado).toEqual({ sucesso: true });
        expect(mocks.prisma.avaliacao.create).toHaveBeenCalledWith({
            data: {
                nota: 4,
                comentario: "Gostei",
                usuario_id: 10,
                produto_id: 5,
                pedido_id: 77,
            },
        });
    });

    it("retorna erro amigável quando a compra já foi avaliada (duplicidade)", async () => {
        mocks.prisma.avaliacao.create.mockRejectedValue({ code: "P2002" });

        const resultado = await criarAvaliacao({ produtoId: 5, nota: 4, comentario: "" });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Você já avaliou este produto para essa compra.",
        });
    });

    it("deixa o Next.js tratar a interrupção da pré-renderização, sem registrar como erro", async () => {
        const interrupcaoDoNext = new Error("connection() rejects when the prerender is complete");
        mocks.connection.mockRejectedValue(interrupcaoDoNext);
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        await expect(buscarPedidoElegivelParaAvaliacao(5)).rejects.toBe(interrupcaoDoNext);

        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("retorna falha segura quando o banco falha na verificação de elegibilidade", async () => {
        mocks.prisma.pedido.findFirst.mockRejectedValue(new Error("db fora"));
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        const pedidoElegivel = await buscarPedidoElegivelParaAvaliacao(5);

        expect(pedidoElegivel).toBeNull();
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});

