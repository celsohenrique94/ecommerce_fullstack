import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    usuarioFindUnique: vi.fn(),
    produtoCreate: vi.fn(),
    produtoUpdate: vi.fn(),
    produtoFindUnique: vi.fn(),
    categoriaCreate: vi.fn(),
    categoriaUpdate: vi.fn(),
    categoriaFindUnique: vi.fn(),
    updateTag: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        usuario: {
            findUnique: mocks.usuarioFindUnique,
        },
        produto: {
            create: mocks.produtoCreate,
            update: mocks.produtoUpdate,
            findUnique: mocks.produtoFindUnique,
        },
        categoria: {
            create: mocks.categoriaCreate,
            update: mocks.categoriaUpdate,
            findUnique: mocks.categoriaFindUnique,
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
import { inserirProdutoNoBanco } from "../adicionar-produto";
import { EditarRegistroCategoria } from "../editar-categoria";
import { EditarRegistroProduto } from "../editar-produto";

const dadosNovoProduto = {
    novoProduto: {
        nome: "Racao",
        slug: "racao",
        descricao: "Racao premium para caes adultos",
        detalhes: { peso: "10kg" },
        preco_centavos: 5000,
        estoque: 10,
        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
        categoria_id: 1,
    },
};

const dadosNovaCategoria = {
    novaCategoria: {
        nome: "Racoes",
        slug: "racoes",
        url_banner: "https://res.cloudinary.com/demo/image/upload/banner.png",
    },
};

const dadosCategoriaSelecionada = {
    categoriaSelecionada: {
        id: 1,
        nome: "Racoes",
        slug: "racoes",
        url_banner: "https://res.cloudinary.com/demo/image/upload/banner.png",
    },
};

const dadosProdutoSelecionado = {
    produtoSelecionado: {
        id: 1,
        nome: "Racao",
        slug: "racao",
        descricao: "Racao premium para caes adultos",
        detalhes: { peso: "10kg" },
        preco_centavos: 5000,
        desconto_percentual: 0,
        estoque: 10,
        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
        categoria_id: 1,
        ativo: true,
    },
};

const RESPOSTA_DE_ACESSO_NEGADO = { sucesso: false, erro: "Acesso negado." };

function chamarTodasAsActionsAdministrativas() {
    return Promise.all([
        inserirProdutoNoBanco(dadosNovoProduto),
        inserirCategoriaNoBanco(dadosNovaCategoria),
        EditarRegistroProduto(dadosProdutoSelecionado),
        EditarRegistroCategoria(dadosCategoriaSelecionada),
    ]);
}

function esperarQueNenhumaEscritaFoiFeita() {
    expect(mocks.produtoCreate).not.toHaveBeenCalled();
    expect(mocks.produtoUpdate).not.toHaveBeenCalled();
    expect(mocks.categoriaCreate).not.toHaveBeenCalled();
    expect(mocks.categoriaUpdate).not.toHaveBeenCalled();
    expect(mocks.updateTag).not.toHaveBeenCalled();
}

describe("autorização das Server Actions do admin", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("nega todas as ações quando não há usuário logado", async () => {
        mocks.auth.mockResolvedValue({ userId: null });

        const resultados = await chamarTodasAsActionsAdministrativas();

        expect(resultados).toEqual([
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
        ]);
        expect(mocks.usuarioFindUnique).not.toHaveBeenCalled();
        esperarQueNenhumaEscritaFoiFeita();
    });

    it("nega todas as ações quando o usuário logado não é administrador", async () => {
        mocks.auth.mockResolvedValue({ userId: "usuario_comum" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: false });

        const resultados = await chamarTodasAsActionsAdministrativas();

        expect(resultados).toEqual([
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
            RESPOSTA_DE_ACESSO_NEGADO,
        ]);
        expect(mocks.usuarioFindUnique).toHaveBeenCalledTimes(4);
        esperarQueNenhumaEscritaFoiFeita();
    });
});
