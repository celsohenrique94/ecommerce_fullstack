import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    prisma: {
        produto: { findMany: vi.fn(), findUnique: vi.fn() },
        pedido: { findMany: vi.fn() },
    },
}));

vi.mock("@clerk/nextjs/server", () => ({
    auth: mocks.auth,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import { criarFerramentas } from "../index";

function normalizarEspacos(texto: string): string {
    return texto.replace(/\u00A0/g, " ");
}

describe("ferramentas do agente", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe("buscar_produtos", () => {
        it("busca somente produtos ativos", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([]);

            const { executores } = criarFerramentas([]);
            await executores.buscar_produtos({ termoDeBusca: "ração" });

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ ativo: true }),
                })
            );
        });

        it("formata o preço e a categoria do produto encontrado", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([
                {
                    id: 1,
                    nome: "Ração Premium",
                    preco_centavos: 5000,
                    estoque: 10,
                    descricao: "Ração para cães",
                    detalhes: null,
                    categoria: { nome: "Cães" },
                },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({ termoDeBusca: "ração" })) as {
                produtos: Array<{
                    produtoId: number;
                    preco_formatado: string;
                    categoria: string;
                }>;
            };

            expect(resultado.produtos[0]).toEqual(
                expect.objectContaining({ produtoId: 1 })
            );
            expect(resultado.produtos[0]).not.toHaveProperty("id");
            expect(normalizarEspacos(resultado.produtos[0].preco_formatado)).toBe("R$ 50,00");
            expect(resultado.produtos[0].categoria).toBe("Cães");
        });
    });

    describe("consultar_pedidos", () => {
        it("pede login quando o cliente não está autenticado", async () => {
            mocks.auth.mockResolvedValue({ userId: null });

            const { executores } = criarFerramentas([]);
            const resultado = await executores.consultar_pedidos({});

            expect(resultado).toEqual({
                erro: "O cliente não está logado. Peça para ele entrar na conta.",
            });
            expect(mocks.prisma.pedido.findMany).not.toHaveBeenCalled();
        });

        it("consulta apenas os pedidos do cliente logado", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([
                {
                    id: 7,
                    status: "PAGO",
                    total_centavos: 5000,
                    criado_em: new Date("2026-01-01T12:00:00.000Z"),
                    itens_pedido: [
                        {
                            quantidade: 2,
                            preco_unidade: 2500,
                            produto: { nome: "Ração" },
                        },
                    ],
                },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.consultar_pedidos({})) as {
                pedidos: Array<{
                    total_formatado: string;
                    data_do_pedido: string;
                    itens: Array<{
                        nome: string;
                        quantidade: number;
                        preco_unitario_formatado: string;
                        subtotal_formatado: string;
                    }>;
                }>;
            };

            expect(mocks.prisma.pedido.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { usuario: { clerk_id: "user_123" } },
                })
            );
            expect(normalizarEspacos(resultado.pedidos[0].total_formatado)).toBe("R$ 50,00");
            expect(resultado.pedidos[0].data_do_pedido).toBe("1 de janeiro de 2026");
            expect(resultado.pedidos[0].itens[0]).toEqual({
                nome: "Ração",
                quantidade: 2,
                preco_unitario_formatado: expect.any(String),
                subtotal_formatado: expect.any(String),
            });
            expect(
                normalizarEspacos(resultado.pedidos[0].itens[0].preco_unitario_formatado)
            ).toBe("R$ 25,00");
            expect(
                normalizarEspacos(resultado.pedidos[0].itens[0].subtotal_formatado)
            ).toBe("R$ 50,00");
        });
    });

    describe("adicionar_ao_carrinho", () => {
        it("recusa quando o produto já está no carrinho", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({
                id: 1,
                nome: "Ração",
                estoque: 10,
            });

            const { executores } = criarFerramentas([{ produtoId: 1, quantidade: 1 }]);
            const resultado = await executores.adicionar_ao_carrinho({
                produtoId: 1,
                quantidade: 2,
            });

            expect(resultado).toEqual(
                expect.objectContaining({ ok: false, produto: "Ração" })
            );
        });

        it("recusa quando o estoque é insuficiente", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({
                id: 1,
                nome: "Ração",
                estoque: 1,
            });

            const { executores } = criarFerramentas([]);
            const resultado = await executores.adicionar_ao_carrinho({
                produtoId: 1,
                quantidade: 2,
            });

            expect(resultado).toEqual({
                ok: false,
                erro: "Só temos 1 unidade(s) em estoque.",
            });
        });

        it("devolve a ação para o navegador quando pode adicionar", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({
                id: 1,
                nome: "Ração",
                estoque: 10,
            });

            const { executores } = criarFerramentas([]);
            const resultado = await executores.adicionar_ao_carrinho({
                produtoId: 1,
                quantidade: 2,
            });

            expect(resultado).toEqual({
                ok: true,
                produto: "Ração",
                quantidade: 2,
                acaoParaONavegador: {
                    tipo: "adicionar_ao_carrinho",
                    produtoId: 1,
                    quantidade: 2,
                },
            });
        });
    });

    describe("remover_do_carrinho", () => {
        it("recusa remover um produto que não está no carrinho", async () => {
            const { executores } = criarFerramentas([{ produtoId: 1, quantidade: 1 }]);
            const resultado = await executores.remover_do_carrinho({ produtoId: 99 });

            expect(resultado).toEqual({
                ok: false,
                erro: "Este produto não está no carrinho do cliente.",
            });
            expect(mocks.prisma.produto.findUnique).not.toHaveBeenCalled();
        });

        it("devolve a ação de remoção quando o item está no carrinho", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({ nome: "Ração" });

            const { executores } = criarFerramentas([{ produtoId: 1, quantidade: 2 }]);
            const resultado = await executores.remover_do_carrinho({ produtoId: 1 });

            expect(resultado).toEqual({
                ok: true,
                produto: "Ração",
                acaoParaONavegador: { tipo: "remover_do_carrinho", produtoId: 1 },
            });
        });
    });

    describe("ver_carrinho", () => {
        it("informa carrinho vazio sem consultar o banco", async () => {
            const { executores } = criarFerramentas([]);
            const resultado = await executores.ver_carrinho({});

            expect(resultado).toEqual(
                expect.objectContaining({ carrinho_vazio: true })
            );
            expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
        });

        it("calcula subtotal e total usando o preço do banco", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([
                { id: 1, nome: "Ração", preco_centavos: 5000 },
                { id: 2, nome: "Coleira", preco_centavos: 2500 },
            ]);

            const { executores } = criarFerramentas([
                { produtoId: 1, quantidade: 2 },
                { produtoId: 2, quantidade: 1 },
            ]);
            const resultado = (await executores.ver_carrinho({})) as {
                itens: Array<{ subtotal_formatado: string }>;
                total_formatado: string;
            };

            expect(normalizarEspacos(resultado.itens[0].subtotal_formatado)).toBe("R$ 100,00");
            expect(normalizarEspacos(resultado.total_formatado)).toBe("R$ 125,00");
        });
    });
});
