import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    usuarioFindUnique: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        usuario: {
            findUnique: mocks.usuarioFindUnique,
        },
    },
}));

import { usuarioPossuiPermissaoDeAdmin } from "../verificar-admin";

describe("usuarioPossuiPermissaoDeAdmin", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("nega quando não há usuário logado e não consulta o banco", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        await expect(usuarioPossuiPermissaoDeAdmin()).resolves.toBe(false);
        expect(mocks.usuarioFindUnique).not.toHaveBeenCalled();
    });

    it("nega quando o usuário logado não existe no banco", async () => {
        mocks.auth.mockResolvedValue({ userId: "usuario_sem_cadastro" });
        mocks.usuarioFindUnique.mockResolvedValue(null);

        await expect(usuarioPossuiPermissaoDeAdmin()).resolves.toBe(false);
    });

    it("nega quando o usuário existe mas não é administrador", async () => {
        mocks.auth.mockResolvedValue({ userId: "usuario_comum" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: false });

        await expect(usuarioPossuiPermissaoDeAdmin()).resolves.toBe(false);
    });

    it("permite quando o usuário é administrador", async () => {
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: true });

        await expect(usuarioPossuiPermissaoDeAdmin()).resolves.toBe(true);
        expect(mocks.usuarioFindUnique).toHaveBeenCalledWith({
            where: { clerk_id: "usuario_admin" },
            select: { admin: true },
        });
    });

    it("nega e registra o erro quando a consulta ao banco falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockRejectedValue(new Error("banco indisponível"));

        await expect(usuarioPossuiPermissaoDeAdmin()).resolves.toBe(false);

        consoleError.mockRestore();
    });
});
