import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    usuarioFindUnique: vi.fn(),
    produtoCreate: vi.fn(),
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

import { MENSAGEM_DESCONTO_INVALIDO } from "@/lib/utils/preco";

import { inserirProdutoNoBanco } from "../adicionar-produto";

function criarNovoProduto(
    sobrescreve: Partial<Parameters<typeof inserirProdutoNoBanco>[0]["novoProduto"]> = {}
) {
    return {
        novoProduto: {
            nome: "Racao",
            slug: "racao",
            descricao: "Racao premium para caes adultos",
            detalhes: { peso: "10kg" },
            preco_centavos: 5000,
            estoque: 10,
            url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
            categoria_id: 1,
            ...sobrescreve,
        },
    };
}

describe("inserirProdutoNoBanco — desconto_percentual", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: true });
    });

    it("usa desconto padrão 0 quando desconto_percentual não é informado", async () => {
        mocks.produtoCreate.mockResolvedValue({ id: 1, desconto_percentual: 0 });

        const resultado = await inserirProdutoNoBanco(criarNovoProduto());

        expect(resultado.sucesso).toBe(true);
        expect(mocks.produtoCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({ desconto_percentual: 0 }),
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("produtos");
        expect(mocks.updateTag).toHaveBeenCalledWith("produto");
    });

    it("aceita e persiste descontos inteiros de 0 a 65", async () => {
        for (const descontoValido of [0, 15, 65]) {
            mocks.produtoCreate.mockResolvedValue({
                id: 1,
                desconto_percentual: descontoValido,
            });

            const resultado = await inserirProdutoNoBanco(
                criarNovoProduto({ desconto_percentual: descontoValido })
            );

            expect(resultado.sucesso).toBe(true);
            expect(mocks.produtoCreate).toHaveBeenLastCalledWith({
                data: expect.objectContaining({ desconto_percentual: descontoValido }),
            });
        }
    });

    it.each([-1, 66, 12.5, Number.NaN])(
        "rejeita desconto inválido (%s) sem gravar no banco",
        async (descontoInvalido) => {
            const resultado = await inserirProdutoNoBanco(
                criarNovoProduto({ desconto_percentual: descontoInvalido })
            );

            expect(resultado).toEqual({
                sucesso: false,
                campo: "desconto_percentual",
                erro: MENSAGEM_DESCONTO_INVALIDO,
            });
            expect(mocks.produtoCreate).not.toHaveBeenCalled();
            expect(mocks.updateTag).not.toHaveBeenCalled();
        }
    );

    it("rejeita preço ou estoque não inteiro sem gravar no banco", async () => {
        const resultadoPreco = await inserirProdutoNoBanco(
            criarNovoProduto({ preco_centavos: 49.9 })
        );
        const resultadoEstoque = await inserirProdutoNoBanco(
            criarNovoProduto({ estoque: 2.5 })
        );

        expect(resultadoPreco.sucesso).toBe(false);
        expect(resultadoEstoque.sucesso).toBe(false);
        expect(mocks.produtoCreate).not.toHaveBeenCalled();
    });
});
