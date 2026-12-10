import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    revalidatePath: vi.fn(),
    usuarioFindUnique: vi.fn(),
    produtoFindFirst: vi.fn(),
    favoritoFindMany: vi.fn(),
    favoritoFindUnique: vi.fn(),
    favoritoDeleteMany: vi.fn(),
    favoritoUpsert: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("next/cache", () => ({
    revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        usuario: { findUnique: mocks.usuarioFindUnique },
        produto: { findFirst: mocks.produtoFindFirst },
        favorito: {
            findMany: mocks.favoritoFindMany,
            findUnique: mocks.favoritoFindUnique,
            deleteMany: mocks.favoritoDeleteMany,
            upsert: mocks.favoritoUpsert,
        },
    },
}));

import { alternarFavorito, buscarIdsFavoritosDoUsuario } from "../favoritos";

describe("ações de favoritos", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("retorna lista vazia sem consultar banco quando visitante não está logado", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const resultado = await buscarIdsFavoritosDoUsuario();

        expect(resultado).toEqual({ sucesso: true, ids: [] });
        expect(mocks.usuarioFindUnique).not.toHaveBeenCalled();
    });

    it("retorna IDs dos produtos favoritos ativos do usuário logado", async () => {
        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.usuarioFindUnique.mockResolvedValue({ id: 7 });
        mocks.favoritoFindMany.mockResolvedValue([{ produto_id: 10 }, { produto_id: 3 }]);

        const resultado = await buscarIdsFavoritosDoUsuario();

        expect(resultado).toEqual({ sucesso: true, ids: [10, 3] });
    });

    it("retorna fallback seguro quando o banco falha ao buscar favoritos", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.usuarioFindUnique.mockRejectedValue(new Error("db offline"));

        const resultado = await buscarIdsFavoritosDoUsuario();

        expect(resultado).toEqual({ sucesso: false, ids: [] });
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("rejeita produtoId inválido antes de acessar autenticação ou banco", async () => {
        const resultado = await alternarFavorito(0);

        expect(resultado).toEqual({ sucesso: false, erro: "PRODUTO_INVALIDO" });
        expect(mocks.auth).not.toHaveBeenCalled();
    });

    it("retorna NAO_AUTENTICADO ao tentar favoritar sem login", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const resultado = await alternarFavorito(5);

        expect(resultado).toEqual({ sucesso: false, erro: "NAO_AUTENTICADO" });
    });

    it("adiciona produto ativo aos favoritos quando ainda não estava salvo", async () => {
        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.usuarioFindUnique.mockResolvedValue({ id: 7 });
        mocks.favoritoFindUnique.mockResolvedValue(null);
        mocks.produtoFindFirst.mockResolvedValue({ id: 5 });
        mocks.favoritoUpsert.mockResolvedValue({});

        const resultado = await alternarFavorito(5);

        expect(resultado).toEqual({ sucesso: true, favoritado: true });
        expect(mocks.favoritoUpsert).toHaveBeenCalledTimes(1);
        expect(mocks.revalidatePath).toHaveBeenCalledWith("/favoritos");
    });

    it("remove dos favoritos quando o produto já estava salvo", async () => {
        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.usuarioFindUnique.mockResolvedValue({ id: 7 });
        mocks.favoritoFindUnique.mockResolvedValue({ produto_id: 5 });
        mocks.favoritoDeleteMany.mockResolvedValue({ count: 1 });

        const resultado = await alternarFavorito(5);

        expect(resultado).toEqual({ sucesso: true, favoritado: false });
        expect(mocks.favoritoDeleteMany).toHaveBeenCalledWith({
            where: { usuario_id: 7, produto_id: 5 },
        });
        expect(mocks.revalidatePath).toHaveBeenCalledWith("/favoritos");
    });

    it("retorna PRODUTO_INDISPONIVEL quando tenta favoritar produto inativo ou inexistente", async () => {
        mocks.auth.mockResolvedValue({ userId: "clerk_1" });
        mocks.usuarioFindUnique.mockResolvedValue({ id: 7 });
        mocks.favoritoFindUnique.mockResolvedValue(null);
        mocks.produtoFindFirst.mockResolvedValue(null);

        const resultado = await alternarFavorito(999);

        expect(resultado).toEqual({ sucesso: false, erro: "PRODUTO_INDISPONIVEL" });
        expect(mocks.favoritoUpsert).not.toHaveBeenCalled();
    });
});
