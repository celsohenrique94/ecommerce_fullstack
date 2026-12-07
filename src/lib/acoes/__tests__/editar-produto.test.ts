import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    prisma: {
        produto: {
            findUnique: vi.fn(),
            update: vi.fn(),
        },
        usuario: {
            findUnique: vi.fn(),
        },
    },
    auth: vi.fn(),
    updateTag: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

vi.mock("next/cache", () => ({
    updateTag: mocks.updateTag,
}));

vi.mock("@/generated/prisma/client", () => {
    class PrismaClientKnownRequestError extends Error {
        code: string;

        constructor(mensagem: string, { code }: { code: string }) {
            super(mensagem);
            this.name = "PrismaClientKnownRequestError";
            this.code = code;
        }
    }

    return {
        Prisma: {
            PrismaClientKnownRequestError,
        },
    };
});

import { Prisma } from "@/generated/prisma/client";
import { MENSAGEM_DESCONTO_INVALIDO } from "@/lib/utils/preco";

import { EditarRegistroProduto } from "../editar-produto";

const produtoAtual = {
    id: 1,
    nome: "Racao",
    slug: "racao",
    descricao: "Racao premium para caes adultos",
    detalhes: { peso: "10kg", sabor: "frango" },
    preco_centavos: 5000,
    desconto_percentual: 0,
    estoque: 10,
    url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
    categoria_id: 2,
    ativo: true,
    criado_em: new Date("2026-01-01T00:00:00.000Z"),
};

type ProdutoEditavel = {
    id: number;
    nome: string;
    slug: string;
    descricao: string;
    detalhes: Record<string, string>;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    url_imagem: string;
    categoria_id: number;
    ativo: boolean;
};

function criarProdutoEditavel(sobrescreve: Partial<ProdutoEditavel> = {}): ProdutoEditavel {
    return {
        id: produtoAtual.id,
        nome: produtoAtual.nome,
        slug: produtoAtual.slug,
        descricao: produtoAtual.descricao,
        detalhes: { ...produtoAtual.detalhes },
        preco_centavos: produtoAtual.preco_centavos,
        desconto_percentual: produtoAtual.desconto_percentual,
        estoque: produtoAtual.estoque,
        url_imagem: produtoAtual.url_imagem,
        categoria_id: produtoAtual.categoria_id,
        ativo: produtoAtual.ativo,
        ...sobrescreve,
    };
}

function criarErroPrisma(codigo: string) {
    return new Prisma.PrismaClientKnownRequestError("Erro simulado do Prisma", {
        code: codigo,
        clientVersion: "teste",
    });
}

describe("EditarRegistroProduto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.prisma.usuario.findUnique.mockResolvedValue({ admin: true });
    });

    it("recusa nome vazio sem consultar o banco", async () => {
        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ nome: "   " }),
        });

        expect(resultado).toEqual({
            sucesso: false,
            campo: "nome",
            erro: "O nome não pode ficar vazio.",
        });
        expect(mocks.prisma.produto.findUnique).not.toHaveBeenCalled();
        expect(mocks.prisma.produto.update).not.toHaveBeenCalled();
    });

    it("retorna produto não encontrado quando o id não existe", async () => {
        mocks.prisma.produto.findUnique.mockResolvedValue(null);

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel(),
        });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Produto não encontrado.",
        });
        expect(mocks.prisma.produto.update).not.toHaveBeenCalled();
    });

    it("não atualiza quando nenhum campo foi alterado", async () => {
        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel(),
        });

        expect(resultado).toEqual({
            sucesso: true,
            alterado: false,
            erro: "Nenhuma alteração foi feita.",
        });
        expect(mocks.prisma.produto.update).not.toHaveBeenCalled();
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("atualiza somente os campos alterados e limpa os valores", async () => {
        const produtoAtualizado = {
            ...produtoAtual,
            nome: "Racao Premium",
            preco_centavos: 6000,
            detalhes: { peso: "15kg" },
            ativo: false,
        };

        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockResolvedValue(produtoAtualizado);

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({
                nome: "  Racao Premium  ",
                preco_centavos: 6000,
                detalhes: { "  peso  ": "  15kg  " },
                ativo: false,
            }),
        });

        expect(mocks.prisma.produto.update).toHaveBeenCalledWith({
            where: { id: produtoAtual.id },
            data: {
                nome: "Racao Premium",
                preco_centavos: 6000,
                detalhes: { peso: "15kg" },
                ativo: false,
            },
        });
        expect(mocks.updateTag).toHaveBeenNthCalledWith(1, "produtos");
        expect(mocks.updateTag).toHaveBeenNthCalledWith(2, "produto");
        expect(resultado).toEqual({
            sucesso: true,
            alterado: true,
            produto: produtoAtualizado,
        });
    });

    it("atualiza desconto_percentual quando alterado dentro de 0 a 65", async () => {
        const produtoAtualizado = {
            ...produtoAtual,
            desconto_percentual: 25,
        };

        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockResolvedValue(produtoAtualizado);

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ desconto_percentual: 25 }),
        });

        expect(mocks.prisma.produto.update).toHaveBeenCalledWith({
            where: { id: produtoAtual.id },
            data: { desconto_percentual: 25 },
        });
        expect(mocks.updateTag).toHaveBeenNthCalledWith(1, "produtos");
        expect(mocks.updateTag).toHaveBeenNthCalledWith(2, "produto");
        expect(resultado).toEqual({
            sucesso: true,
            alterado: true,
            produto: produtoAtualizado,
        });
    });

    it("normaliza o slug para minúsculas ao editar produto", async () => {
        const produtoAtualizado = { ...produtoAtual, slug: "racao-nova" };
        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockResolvedValue(produtoAtualizado);

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ slug: "  Racao-Nova  " }),
        });

        expect(mocks.prisma.produto.update).toHaveBeenCalledWith({
            where: { id: produtoAtual.id },
            data: { slug: "racao-nova" },
        });
        expect(resultado.sucesso).toBe(true);
    });

    it.each([-1, 66, 10.5, Number.NaN])(
        "recusa desconto_percentual inválido (%s) sem consultar o banco",
        async (descontoInvalido) => {
            const resultado = await EditarRegistroProduto({
                produtoSelecionado: criarProdutoEditavel({
                    desconto_percentual: descontoInvalido,
                }),
            });

            expect(resultado).toEqual({
                sucesso: false,
                campo: "desconto_percentual",
                erro: MENSAGEM_DESCONTO_INVALIDO,
            });
            expect(mocks.prisma.produto.findUnique).not.toHaveBeenCalled();
            expect(mocks.prisma.produto.update).not.toHaveBeenCalled();
        }
    );

    it("traduz conflito de slug para erro no campo slug", async () => {
        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockRejectedValue(criarErroPrisma("P2002"));

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ slug: "racao-premium" }),
        });

        expect(resultado).toEqual({
            sucesso: false,
            campo: "slug",
            erro: "Já existe um produto cadastrado com esse slug. Escolha outro.",
        });
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("traduz categoria inexistente para erro no campo categoria_id", async () => {
        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockRejectedValue(criarErroPrisma("P2003"));

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ categoria_id: 999 }),
        });

        expect(resultado).toEqual({
            sucesso: false,
            campo: "categoria_id",
            erro: "A categoria selecionada não foi encontrada no banco.",
        });
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("traduz registro inexistente no update para produto não encontrado", async () => {
        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockRejectedValue(criarErroPrisma("P2025"));

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ nome: "Racao Premium" }),
        });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Produto não encontrado.",
        });
        expect(mocks.updateTag).not.toHaveBeenCalled();
    });

    it("retorna erro genérico para falhas inesperadas", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        mocks.prisma.produto.findUnique.mockResolvedValue(produtoAtual);
        mocks.prisma.produto.update.mockRejectedValue(new Error("falha inesperada"));

        const resultado = await EditarRegistroProduto({
            produtoSelecionado: criarProdutoEditavel({ nome: "Racao Premium" }),
        });

        expect(resultado).toEqual({
            sucesso: false,
            erro: "Ocorreu um erro interno ao atualizar o produto. Tente novamente.",
        });
        expect(mocks.updateTag).not.toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
