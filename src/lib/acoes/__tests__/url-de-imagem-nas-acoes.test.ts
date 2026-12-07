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

const URL_DO_CLOUDINARY = "https://res.cloudinary.com/demo/image/upload/produto.png";
const URL_EXTERNA = "https://exemplo.com/produto.png";
const MENSAGEM_ESPERADA =
    "A URL da imagem deve ser do Cloudinary (https://res.cloudinary.com/...).";

function criarNovoProduto(urlImagem: string) {
    return {
        novoProduto: {
            nome: "Racao",
            slug: "racao",
            descricao: "Racao premium para caes adultos",
            detalhes: { peso: "10kg" },
            preco_centavos: 5000,
            estoque: 10,
            url_imagem: urlImagem,
            categoria_id: 1,
        },
    };
}

function criarNovaCategoria(urlBanner: string) {
    return {
        novaCategoria: {
            nome: "Racoes",
            slug: "racoes",
            url_banner: urlBanner,
        },
    };
}

function criarProdutoAtual(urlImagem: string) {
    return {
        id: 1,
        nome: "Racao",
        slug: "racao",
        descricao: "Racao premium para caes adultos",
        detalhes: { peso: "10kg" },
        preco_centavos: 5000,
        desconto_percentual: 0,
        estoque: 10,
        url_imagem: urlImagem,
        categoria_id: 1,
        ativo: true,
        criado_em: new Date("2026-01-01T00:00:00.000Z"),
    };
}

function criarProdutoSelecionado(urlImagem: string) {
    return {
        produtoSelecionado: {
            id: 1,
            nome: "Racao",
            slug: "racao",
            descricao: "Racao premium para caes adultos",
            detalhes: { peso: "10kg" },
            preco_centavos: 5000,
            desconto_percentual: 0,
            estoque: 10,
            url_imagem: urlImagem,
            categoria_id: 1,
            ativo: true,
        },
    };
}

function criarCategoriaAtual(urlBanner: string) {
    return {
        id: 1,
        nome: "Racoes",
        slug: "racoes",
        url_banner: urlBanner,
    };
}

function criarCategoriaSelecionada(urlBanner: string) {
    return {
        categoriaSelecionada: {
            id: 1,
            nome: "Racoes",
            slug: "racoes",
            url_banner: urlBanner,
        },
    };
}

describe("URLs de imagem restritas ao Cloudinary", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: true });
    });

    it("recusa cadastrar produto com URL de outro domínio", async () => {
        const resultado = await inserirProdutoNoBanco(criarNovoProduto(URL_EXTERNA));

        expect(resultado).toEqual({
            sucesso: false,
            campo: "url_imagem",
            erro: MENSAGEM_ESPERADA,
        });
        expect(mocks.produtoCreate).not.toHaveBeenCalled();
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("continua cadastrando produto com URL do Cloudinary", async () => {
        mocks.produtoCreate.mockResolvedValue({ id: 10 });

        const resultado = await inserirProdutoNoBanco(
            criarNovoProduto(`  ${URL_DO_CLOUDINARY}  `)
        );

        expect(resultado).toEqual({ sucesso: true, produto: { id: 10 } });
        expect(mocks.produtoCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ url_imagem: URL_DO_CLOUDINARY }),
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("produtos");
    });

    it("recusa cadastrar categoria com banner de outro domínio", async () => {
        const resultado = await inserirCategoriaNoBanco(criarNovaCategoria(URL_EXTERNA));

        expect(resultado).toEqual({
            sucesso: false,
            campo: "url_banner",
            erro: MENSAGEM_ESPERADA,
        });
        expect(mocks.categoriaCreate).not.toHaveBeenCalled();
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("continua cadastrando categoria com banner do Cloudinary", async () => {
        mocks.categoriaCreate.mockResolvedValue({ id: 10 });

        const resultado = await inserirCategoriaNoBanco(
            criarNovaCategoria(`  ${URL_DO_CLOUDINARY}  `)
        );

        expect(resultado).toEqual({ sucesso: true, categoria: { id: 10 } });
        expect(mocks.categoriaCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ url_banner: URL_DO_CLOUDINARY }),
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("categorias");
    });

    it("recusa editar produto para URL de outro domínio sem consultar o banco", async () => {
        const resultado = await EditarRegistroProduto(criarProdutoSelecionado(URL_EXTERNA));

        expect(resultado).toEqual({
            sucesso: false,
            campo: "url_imagem",
            erro: MENSAGEM_ESPERADA,
        });
        expect(mocks.produtoFindUnique).not.toHaveBeenCalled();
        expect(mocks.produtoUpdate).not.toHaveBeenCalled();
    });

    it("continua editando produto com URL do Cloudinary", async () => {
        const produtoAtual = criarProdutoAtual(
            "https://res.cloudinary.com/demo/image/upload/produto-antigo.png"
        );
        const produtoAtualizado = criarProdutoAtual(URL_DO_CLOUDINARY);

        mocks.produtoFindUnique.mockResolvedValue(produtoAtual);
        mocks.produtoUpdate.mockResolvedValue(produtoAtualizado);

        const resultado = await EditarRegistroProduto(
            criarProdutoSelecionado(URL_DO_CLOUDINARY)
        );

        expect(mocks.produtoUpdate).toHaveBeenCalledWith({
            where: { id: produtoAtual.id },
            data: { url_imagem: URL_DO_CLOUDINARY },
        });
        expect(resultado).toEqual({
            sucesso: true,
            alterado: true,
            produto: produtoAtualizado,
        });
    });

    it("recusa editar categoria para banner de outro domínio sem consultar o banco", async () => {
        const resultado = await EditarRegistroCategoria(
            criarCategoriaSelecionada(URL_EXTERNA)
        );

        expect(resultado).toEqual({
            sucesso: false,
            campo: "url_banner",
            erro: MENSAGEM_ESPERADA,
        });
        expect(mocks.categoriaFindUnique).not.toHaveBeenCalled();
        expect(mocks.categoriaUpdate).not.toHaveBeenCalled();
    });

    it("continua editando categoria com banner do Cloudinary", async () => {
        const categoriaAtual = criarCategoriaAtual(
            "https://res.cloudinary.com/demo/image/upload/banner-antigo.png"
        );
        const categoriaAtualizada = criarCategoriaAtual(URL_DO_CLOUDINARY);

        mocks.categoriaFindUnique.mockResolvedValue(categoriaAtual);
        mocks.categoriaUpdate.mockResolvedValue(categoriaAtualizada);

        const resultado = await EditarRegistroCategoria(
            criarCategoriaSelecionada(URL_DO_CLOUDINARY)
        );

        expect(mocks.categoriaUpdate).toHaveBeenCalledWith({
            where: { id: categoriaAtual.id },
            data: { url_banner: URL_DO_CLOUDINARY },
        });
        expect(resultado).toEqual({
            sucesso: true,
            alterado: true,
            categoria: categoriaAtualizada,
        });
    });
});
