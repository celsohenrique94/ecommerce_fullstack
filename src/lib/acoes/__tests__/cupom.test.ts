import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    usuarioFindUnique: vi.fn(),
    cupomCreate: vi.fn(),
    cupomFindUnique: vi.fn(),
    cupomUpdate: vi.fn(),
    pedidoFindFirst: vi.fn(),
    updateTag: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        usuario: { findUnique: mocks.usuarioFindUnique },
        cupom: {
            create: mocks.cupomCreate,
            findUnique: mocks.cupomFindUnique,
            update: mocks.cupomUpdate,
        },
        pedido: { findFirst: mocks.pedidoFindFirst },
    },
}));

vi.mock("next/cache", () => ({
    updateTag: mocks.updateTag,
}));

vi.mock("@/generated/prisma/client", () => {
    class PrismaClientKnownRequestError extends Error {
        code: string;
        constructor(mensagem: string, { code }: { code: string }) {
            super(mensagem);
            this.code = code;
        }
    }

    return {
        Prisma: { PrismaClientKnownRequestError },
    };
});

import { inserirCupomNoBanco } from "../adicionar-cupom";
import { validarCupomParaCarrinho } from "../cupom";
import { EditarRegistroCupom } from "../editar-cupom";

describe("actions de cupom (admin e carrinho)", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.auth.mockResolvedValue({ userId: "usuario_admin" });
        mocks.usuarioFindUnique.mockResolvedValue({ admin: true });
    });

    it("nega criação e edição de cupom para não administrador", async () => {
        mocks.usuarioFindUnique.mockResolvedValue({ admin: false });

        const [criacao, edicao] = await Promise.all([
            inserirCupomNoBanco({
                novoCupom: { codigo: "BEMVINDO10", desconto_percentual: 10 },
            }),
            EditarRegistroCupom({
                cupomSelecionado: {
                    id: 1,
                    codigo: "BEMVINDO10",
                    desconto_percentual: 10,
                    valor_minimo_centavos: 0,
                    valido_ate: null,
                    ativo: true,
                },
            }),
        ]);

        expect(criacao).toEqual({ sucesso: false, erro: "Acesso negado." });
        expect(edicao).toEqual({ sucesso: false, erro: "Acesso negado." });
        expect(mocks.cupomCreate).not.toHaveBeenCalled();
        expect(mocks.cupomUpdate).not.toHaveBeenCalled();
    });

    it("cria cupom válido normalizando código para maiúsculas e invalida cache", async () => {
        mocks.cupomCreate.mockResolvedValue({ id: 1, codigo: "PET15" });

        const resultado = await inserirCupomNoBanco({
            novoCupom: {
                codigo: "  pet15 ",
                desconto_percentual: 15,
                valor_minimo_centavos: 10000,
                valido_ate: "2026-12-31",
            },
        });

        expect(resultado.sucesso).toBe(true);
        expect(mocks.cupomCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({
                codigo: "PET15",
                desconto_percentual: 15,
                valor_minimo_centavos: 10000,
                ativo: true,
            }),
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("cupons");
    });

    it.each([0, 21, 10.5])(
        "recusa cadastrar cupom com desconto fora de 1 a 20 (%s)",
        async (descontoInvalido) => {
            const resultado = await inserirCupomNoBanco({
                novoCupom: {
                    codigo: "BEMVINDO10",
                    desconto_percentual: descontoInvalido,
                },
            });

            expect(resultado).toEqual({
                sucesso: false,
                campo: "desconto_percentual",
                erro: "Informe um desconto inteiro entre 1 e 20.",
            });
            expect(mocks.cupomCreate).not.toHaveBeenCalled();
        }
    );

    it("edita apenas campos alterados do cupom", async () => {
        mocks.cupomFindUnique.mockResolvedValue({
            id: 1,
            codigo: "PET10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        mocks.cupomUpdate.mockResolvedValue({ id: 1, codigo: "PET10", ativo: false });

        const resultado = await EditarRegistroCupom({
            cupomSelecionado: {
                id: 1,
                codigo: "pet10",
                desconto_percentual: 10,
                valor_minimo_centavos: 0,
                valido_ate: "",
                ativo: false,
            },
        });

        expect(mocks.cupomUpdate).toHaveBeenCalledWith({
            where: { id: 1 },
            data: { ativo: false },
        });
        expect(mocks.updateTag).toHaveBeenCalledWith("cupons");
        expect(resultado).toEqual(expect.objectContaining({ sucesso: true, alterado: true }));
    });

    it("permite visitante deslogado validar cupom válido no carrinho", async () => {
        mocks.auth.mockResolvedValue({ userId: null });
        mocks.cupomFindUnique.mockResolvedValue({
            id: 3,
            codigo: "BEMVINDO10",
            desconto_percentual: 10,
            valor_minimo_centavos: 5000,
            valido_ate: null,
            ativo: true,
        });

        const resultado = await validarCupomParaCarrinho("bemvindo10", 10000);

        expect(resultado).toEqual({
            sucesso: true,
            dados: {
                id: 3,
                codigo: "BEMVINDO10",
                descontoPercentual: 10,
                valorMinimoCentavos: 5000,
            },
        });
        expect(mocks.pedidoFindFirst).not.toHaveBeenCalled();
    });

    it("bloqueia cupom já utilizado quando usuário logado já tem pedido PAGO ou PENDENTE", async () => {
        mocks.auth.mockResolvedValue({ userId: "user_123" });
        mocks.cupomFindUnique.mockResolvedValue({
            id: 3,
            codigo: "BEMVINDO10",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: null,
            ativo: true,
        });
        mocks.pedidoFindFirst.mockResolvedValue({ id: 42 });

        const resultado = await validarCupomParaCarrinho("BEMVINDO10", 10000);

        expect(resultado).toEqual({
            sucesso: false,
            codigo: "CUPOM_JA_UTILIZADO",
            erro: "Você já utilizou este cupom em outro pedido.",
        });
    });

    it("rejeita cupom expirado ou abaixo do valor mínimo", async () => {
        mocks.auth.mockResolvedValue({ userId: null });
        mocks.cupomFindUnique.mockResolvedValueOnce({
            id: 3,
            codigo: "ANTIGO",
            desconto_percentual: 10,
            valor_minimo_centavos: 0,
            valido_ate: new Date("2020-01-01T00:00:00.000Z"),
            ativo: true,
        });

        const expirado = await validarCupomParaCarrinho("ANTIGO", 10000);
        expect(expirado).toEqual(
            expect.objectContaining({ sucesso: false, codigo: "CUPOM_EXPIRADO" })
        );

        mocks.cupomFindUnique.mockResolvedValueOnce({
            id: 4,
            codigo: "MIN200",
            desconto_percentual: 15,
            valor_minimo_centavos: 20000,
            valido_ate: null,
            ativo: true,
        });

        const abaixoMinimo = await validarCupomParaCarrinho("MIN200", 10000);
        expect(abaixoMinimo).toEqual(
            expect.objectContaining({ sucesso: false, codigo: "CUPOM_VALOR_MINIMO" })
        );
    });
});
