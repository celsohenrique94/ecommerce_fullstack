import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    prisma: {
        $queryRaw: vi.fn(),
        limite_assistente: { deleteMany: vi.fn() },
    },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import { requisicaoEstaPermitida } from "../limite-de-requisicoes";

describe("limite de requisições do chat", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.limite_assistente.deleteMany.mockResolvedValue({ count: 0 });
    });

    it("permite a 20ª requisição da janela e bloqueia a 21ª", async () => {
        mocks.prisma.$queryRaw.mockResolvedValueOnce([{ quantidade: 20 }]);
        expect(await requisicaoEstaPermitida("ip-a")).toBe(true);

        mocks.prisma.$queryRaw.mockResolvedValueOnce([{ quantidade: 21 }]);
        expect(await requisicaoEstaPermitida("ip-a")).toBe(false);
    });

    it("apaga registros vencidos somente quando uma nova janela começa", async () => {
        mocks.prisma.$queryRaw.mockResolvedValueOnce([{ quantidade: 2 }]);
        await requisicaoEstaPermitida("ip-a");
        expect(mocks.prisma.limite_assistente.deleteMany).not.toHaveBeenCalled();

        mocks.prisma.$queryRaw.mockResolvedValueOnce([{ quantidade: 1 }]);
        await requisicaoEstaPermitida("ip-a");
        expect(mocks.prisma.limite_assistente.deleteMany).toHaveBeenCalledTimes(1);
    });

    it("permite a requisição mesmo quando a limpeza dos vencidos falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.prisma.$queryRaw.mockResolvedValue([{ quantidade: 1 }]);
        mocks.prisma.limite_assistente.deleteMany.mockRejectedValue(new Error("falha na limpeza"));

        expect(await requisicaoEstaPermitida("ip-a")).toBe(true);
        consoleError.mockRestore();
    });
});
