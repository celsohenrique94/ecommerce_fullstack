import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    usuarioPossuiPermissaoDeAdmin: vi.fn(),
    prisma: {
        pedido: {
            findUnique: vi.fn(),
            update: vi.fn(),
        },
    },
}));

vi.mock("../verificar-admin", () => ({
    usuarioPossuiPermissaoDeAdmin: mocks.usuarioPossuiPermissaoDeAdmin,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

vi.mock("@/generated/prisma/client", () => ({
    Prisma: {
        PrismaClientKnownRequestError: class extends Error {
            code: string;
            constructor(message: string, code: string) {
                super(message);
                this.code = code;
            }
        },
    },
}));

import { atualizarStatusEntregaPedido } from "../admin-pedidos";

describe("atualizarStatusEntregaPedido", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(true);
    });

    it("nega acesso quando o usuário não é administrador", async () => {
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(false);

        const resultado = await atualizarStatusEntregaPedido({
            pedidoId: 10,
            statusEntrega: "ENVIADO",
        });

        expect(resultado).toEqual({ sucesso: false, erro: "Acesso negado." });
        expect(mocks.prisma.pedido.findUnique).not.toHaveBeenCalled();
    });

    it("recusa pedido inválido ou status de entrega inválido", async () => {
        expect(
            await atualizarStatusEntregaPedido({
                pedidoId: 0,
                statusEntrega: "ENVIADO",
            })
        ).toEqual({ sucesso: false, erro: "Pedido inválido." });

        expect(
            await atualizarStatusEntregaPedido({
                pedidoId: 10,
                statusEntrega: "INEXISTENTE" as never,
            })
        ).toEqual({ sucesso: false, erro: "Status de entrega inválido." });
    });

    it("recusa alterar status de entrega de pedido não pago", async () => {
        mocks.prisma.pedido.findUnique.mockResolvedValue({
            id: 10,
            status: "PENDENTE",
            status_entrega: "AGUARDANDO_ENVIO",
        });

        const resultado = await atualizarStatusEntregaPedido({
            pedidoId: 10,
            statusEntrega: "EM_SEPARACAO",
        });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Só é possível atualizar a entrega de pedidos pagos.",
        });
        expect(mocks.prisma.pedido.update).not.toHaveBeenCalled();
    });

    it("retorna alterado=false sem gravar no banco quando o status já é o mesmo", async () => {
        mocks.prisma.pedido.findUnique.mockResolvedValue({
            id: 10,
            status: "PAGO",
            status_entrega: "ENVIADO",
        });

        const resultado = await atualizarStatusEntregaPedido({
            pedidoId: 10,
            statusEntrega: "ENVIADO",
        });

        expect(resultado).toEqual({
            sucesso: true,
            alterado: false,
            statusEntrega: "ENVIADO",
        });
        expect(mocks.prisma.pedido.update).not.toHaveBeenCalled();
    });

    it("atualiza o status de entrega de um pedido pago", async () => {
        mocks.prisma.pedido.findUnique.mockResolvedValue({
            id: 10,
            status: "PAGO",
            status_entrega: "AGUARDANDO_ENVIO",
        });
        mocks.prisma.pedido.update.mockResolvedValue({ id: 10, status_entrega: "EM_SEPARACAO" });

        const resultado = await atualizarStatusEntregaPedido({
            pedidoId: 10,
            statusEntrega: "EM_SEPARACAO",
        });

        expect(mocks.prisma.pedido.update).toHaveBeenCalledWith({
            where: { id: 10 },
            data: { status_entrega: "EM_SEPARACAO" },
        });
        expect(resultado).toEqual({
            sucesso: true,
            alterado: true,
            statusEntrega: "EM_SEPARACAO",
        });
    });

    it("trata falha inesperada do banco retornando erro amigável", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.pedido.findUnique.mockRejectedValue(new Error("connection refused"));

        const resultado = await atualizarStatusEntregaPedido({
            pedidoId: 10,
            statusEntrega: "ENTREGUE",
        });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Não foi possível atualizar o status de entrega. Tente novamente.",
        });
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
