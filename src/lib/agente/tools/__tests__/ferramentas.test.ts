import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    prisma: {
        produto: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
        pedido: { findMany: vi.fn(), count: vi.fn(), aggregate: vi.fn() },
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

function criarPedidoDoBanco(id: number) {
    return {
        id,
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
    };
}

describe("ferramentas do agente", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe("buscar_produtos", () => {
        it("busca somente produtos ativos, com ordenação determinística", async () => {
            mocks.prisma.produto.count.mockResolvedValue(0);
            mocks.prisma.produto.findMany.mockResolvedValue([]);

            const { executores } = criarFerramentas([]);
            await executores.buscar_produtos({ termoDeBusca: "ração" });

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ ativo: true }),
                    orderBy: [{ estoque: "desc" }, { nome: "asc" }],
                    skip: 0,
                    take: 6,
                })
            );
        });

        it("formata o preço e a categoria do produto encontrado", async () => {
            mocks.prisma.produto.count.mockResolvedValue(1);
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
                totalEncontrado: number;
                temMais: boolean;
            };

            expect(resultado.produtos[0]).toEqual(
                expect.objectContaining({ produtoId: 1 })
            );
            expect(resultado.produtos[0]).not.toHaveProperty("id");
            expect(normalizarEspacos(resultado.produtos[0].preco_formatado)).toBe("R$ 50,00");
            expect(resultado.produtos[0].categoria).toBe("Cães");
            expect(resultado.totalEncontrado).toBe(1);
            expect(resultado.temMais).toBe(false);
        });

        it("pagina os resultados e sinaliza quando há mais produtos", async () => {
            mocks.prisma.produto.count.mockResolvedValue(7);
            mocks.prisma.produto.findMany.mockResolvedValue([
                { id: 1, nome: "Ração A", preco_centavos: 1000, estoque: 5, descricao: "", detalhes: null, categoria: { nome: "Cães" } },
                { id: 2, nome: "Ração B", preco_centavos: 1000, estoque: 5, descricao: "", detalhes: null, categoria: { nome: "Cães" } },
                { id: 3, nome: "Ração C", preco_centavos: 1000, estoque: 5, descricao: "", detalhes: null, categoria: { nome: "Cães" } },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({
                termoDeBusca: "ração",
                limite: 3,
                pagina: 1,
            })) as {
                totalEncontrado: number;
                temMais: boolean;
            };

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ skip: 3, take: 3 })
            );
            expect(resultado.totalEncontrado).toBe(7);
            expect(resultado.temMais).toBe(true);
        });

        it("recusa um limite acima do teto permitido", async () => {
            const { executores } = criarFerramentas([]);

            await expect(
                executores.buscar_produtos({ termoDeBusca: "ração", limite: 21 })
            ).rejects.toThrow();
            expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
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

        it("consulta apenas os pedidos do cliente logado e devolve o resumo pago", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([criarPedidoDoBanco(7)]);
            mocks.prisma.pedido.count.mockResolvedValue(1);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _sum: { total_centavos: 5000 },
            });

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
                totalDePedidos: number;
                temMais: boolean;
                resumo: { total_pago_formatado: string };
            };

            expect(mocks.prisma.pedido.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { usuario: { clerk_id: "user_123" } },
                    skip: 0,
                    take: 6,
                })
            );
            expect(mocks.prisma.pedido.aggregate).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ status: "PAGO" }),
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
            expect(resultado.totalDePedidos).toBe(1);
            expect(resultado.temMais).toBe(false);
            expect(normalizarEspacos(resultado.resumo.total_pago_formatado)).toBe("R$ 50,00");
        });

        it("filtra os pedidos pelo período informado no fuso de São Paulo", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([]);
            mocks.prisma.pedido.count.mockResolvedValue(0);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _sum: { total_centavos: null },
            });

            const { executores } = criarFerramentas([]);
            await executores.consultar_pedidos({
                dataInicio: "2026-01-01",
                dataFim: "2026-01-31",
            });

            expect(mocks.prisma.pedido.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        criado_em: {
                            gte: new Date("2026-01-01T00:00:00.000-03:00"),
                            lte: new Date("2026-01-31T23:59:59.999-03:00"),
                        },
                    }),
                })
            );
        });

        it("pagina os pedidos e sinaliza quando há mais", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue(
                Array.from({ length: 6 }, (_, indice) => criarPedidoDoBanco(indice + 1))
            );
            mocks.prisma.pedido.count.mockResolvedValue(7);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _sum: { total_centavos: 30000 },
            });

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.consultar_pedidos({})) as {
                temMais: boolean;
                totalDePedidos: number;
            };

            expect(mocks.prisma.pedido.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ skip: 0, take: 6 })
            );
            expect(resultado.totalDePedidos).toBe(7);
            expect(resultado.temMais).toBe(true);
        });

        it("recusa um período com data inicial posterior à final", async () => {
            const { executores } = criarFerramentas([]);

            await expect(
                executores.consultar_pedidos({
                    dataInicio: "2026-02-01",
                    dataFim: "2026-01-01",
                })
            ).rejects.toThrow();
            expect(mocks.auth).not.toHaveBeenCalled();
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

        it("aceita quantidade acima de 20 quando o estoque permite", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({
                id: 1,
                nome: "Ração",
                estoque: 50,
            });

            const { executores } = criarFerramentas([]);
            const resultado = await executores.adicionar_ao_carrinho({
                produtoId: 1,
                quantidade: 25,
            });

            expect(resultado).toEqual(
                expect.objectContaining({ ok: true, quantidade: 25 })
            );
        });

        it("recusa quantidade acima do limite técnico do banco", async () => {
            const { executores } = criarFerramentas([]);

            await expect(
                executores.adicionar_ao_carrinho({ produtoId: 1, quantidade: 32_768 })
            ).rejects.toThrow();
            expect(mocks.prisma.produto.findUnique).not.toHaveBeenCalled();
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
