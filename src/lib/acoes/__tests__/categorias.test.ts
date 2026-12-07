import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    usuarioFindUnique: vi.fn(),
    categoriaCreate: vi.fn(),
    categoriaFindUnique: vi.fn(),
    categoriaUpdate: vi.fn(),
    updateTag: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        usuario: { findUnique: mocks.usuarioFindUnique },
        categoria: {
            create: mocks.categoriaCreate,
            findUnique: mocks.categoriaFindUnique,
            update: mocks.categoriaUpdate,
        },
    },
}));

vi.mock("next/cache", () => ({
    updateTag: mocks.updateTag,
}));

vi.mock("@/generated/prisma/client", () => ({
    Prisma: {
        PrismaClientKnownRequestError: class extends Error {},
    },
}));

import { inserirCategoriaNoBanco } from "../adicionar-categoria";
import { EditarRegistroCategoria } from "../editar-categoria";

const URL_DO_CLOUDINARY = "https://res.cloudinary.com/demo/image/upload/banner.png";

describe("validação de slug reservado nas actions de categoria", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: true });
    });

    it("recusa cadastrar categoria com slug reservado 'ofertas'", async () => {
        const resultado = await inserirCategoriaNoBanco({
            novaCategoria: {
                nome: "Ofertas",
                slug: "  Ofertas  ",
                url_banner: URL_DO_CLOUDINARY,
            },
        });

        expect(resultado).toEqual({
            sucesso: false,
            campo: "slug",
            erro: 'O slug "ofertas" é reservado pela loja. Escolha outro.',
        });
        expect(mocks.categoriaCreate).not.toHaveBeenCalled();
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("recusa editar categoria para slug reservado 'ofertas' sem consultar o banco", async () => {
        const resultado = await EditarRegistroCategoria({
            categoriaSelecionada: {
                id: 1,
                nome: "Ofertas",
                slug: "OFERTAS",
                url_banner: URL_DO_CLOUDINARY,
            },
        });

        expect(resultado).toEqual({
            sucesso: false,
            campo: "slug",
            erro: 'O slug "ofertas" é reservado pela loja. Escolha outro.',
        });
        expect(mocks.categoriaFindUnique).not.toHaveBeenCalled();
        expect(mocks.categoriaUpdate).not.toHaveBeenCalled();
    });

    it("normaliza o slug para minúsculas ao editar categoria", async () => {
        mocks.categoriaFindUnique.mockResolvedValue({
            id: 1,
            nome: "Peixes",
            slug: "peixes",
            url_banner: URL_DO_CLOUDINARY,
        });
        mocks.categoriaUpdate.mockResolvedValue({
            id: 1,
            nome: "Peixes",
            slug: "aquarios",
            url_banner: URL_DO_CLOUDINARY,
        });

        const resultado = await EditarRegistroCategoria({
            categoriaSelecionada: {
                id: 1,
                nome: "Peixes",
                slug: "  Aquarios  ",
                url_banner: URL_DO_CLOUDINARY,
            },
        });

        expect(mocks.categoriaUpdate).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { slug: "aquarios" },
        });
        expect(resultado.sucesso).toBe(true);
    });
});
