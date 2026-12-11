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

function criarPedidoDoBanco(
    id: number,
    sobrescreve: {
        status?: "PAGO" | "PENDENTE";
        status_entrega?: "AGUARDANDO_ENVIO" | "EM_SEPARACAO" | "ENVIADO" | "ENTREGUE";
        frete_centavos?: number;
        desconto_cupom_centavos?: number;
        codigo_cupom?: string | null;
        cidade_entrega?: string | null;
        uf_entrega?: string | null;
    } = {}
) {
    return {
        id,
        status: "PAGO",
        status_entrega: "AGUARDANDO_ENVIO",
        total_centavos: 5000,
        frete_centavos: 0,
        desconto_cupom_centavos: 0,
        codigo_cupom: null,
        cidade_entrega: null,
        uf_entrega: null,
        criado_em: new Date("2026-01-01T12:00:00.000Z"),
        itens_pedido: [
            {
                quantidade: 2,
                preco_unidade: 2500,
                produto: { nome: "Ração" },
            },
        ],
        ...sobrescreve,
    };
}

describe("ferramentas do agente", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe("buscar_produtos", () => {
        it("busca somente produtos ativos, com ordenação determinística", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([]);

            const { executores } = criarFerramentas([]);
            await executores.buscar_produtos({ termoDeBusca: "ração" });

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ ativo: true }),
                    orderBy: [{ estoque: "desc" }, { nome: "asc" }],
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
                    desconto_percentual: 0,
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
            mocks.prisma.produto.findMany.mockResolvedValue(
                Array.from({ length: 7 }, (_, indice) => ({
                    id: indice + 1,
                    nome: `Ração ${indice + 1}`,
                    preco_centavos: 1000,
                    desconto_percentual: 0,
                    estoque: 5,
                    descricao: "",
                    detalhes: null,
                    categoria: { nome: "Cães" },
                }))
            );

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({
                termoDeBusca: "ração",
                limite: 3,
                pagina: 1,
            })) as {
                produtos: Array<{ nome: string }>;
                totalEncontrado: number;
                temMais: boolean;
            };

            expect(resultado.produtos.map((produto) => produto.nome)).toEqual([
                "Ração 4",
                "Ração 5",
                "Ração 6",
            ]);
            expect(resultado.totalEncontrado).toBe(7);
            expect(resultado.temMais).toBe(true);
        });

        it("retorna preço com desconto e dados da promoção quando há desconto", async () => {
            mocks.prisma.produto.count.mockResolvedValue(1);
            mocks.prisma.produto.findMany.mockResolvedValue([
                {
                    id: 1,
                    nome: "Ração Premium",
                    preco_centavos: 5000,
                    desconto_percentual: 20,
                    estoque: 10,
                    descricao: "Ração para cães",
                    detalhes: null,
                    categoria: { nome: "Cães" },
                },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({ termoDeBusca: "ração" })) as {
                produtos: Array<{
                    preco_formatado: string;
                    preco_original_formatado?: string;
                    desconto_percentual?: number;
                }>;
            };

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    select: expect.objectContaining({ desconto_percentual: true }),
                })
            );
            expect(normalizarEspacos(resultado.produtos[0].preco_formatado)).toBe("R$ 39,99");
            expect(normalizarEspacos(resultado.produtos[0].preco_original_formatado ?? "")).toBe(
                "R$ 50,00"
            );
            expect(resultado.produtos[0].desconto_percentual).toBe(20);
        });

        it("lista apenas produtos em promoção quando apenasPromocoes é true sem termoDeBusca", async () => {
            mocks.prisma.produto.count.mockResolvedValue(1);
            mocks.prisma.produto.findMany.mockResolvedValue([
                {
                    id: 5,
                    nome: "Aquário 40L",
                    preco_centavos: 25000,
                    desconto_percentual: 19,
                    estoque: 4,
                    descricao: "Aquário de vidro",
                    detalhes: null,
                    categoria: { nome: "Peixes" },
                },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({
                apenasPromocoes: true,
            })) as {
                produtos: Array<{ nome: string; desconto_percentual?: number }>;
            };

            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { ativo: true, desconto_percentual: { gt: 0 } },
                    orderBy: [
                        { desconto_percentual: "desc" },
                        { estoque: "desc" },
                        { nome: "asc" },
                    ],
                })
            );
            expect(resultado.produtos[0].nome).toBe("Aquário 40L");
            expect(resultado.produtos[0].desconto_percentual).toBe(19);
        });

        it("encontra produtos acentuados e não acentuados na mesma busca sem acento", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([
                {
                    id: 5,
                    nome: "Aquário 40L",
                    preco_centavos: 25000,
                    desconto_percentual: 19,
                    estoque: 4,
                    descricao: "Aquário de vidro",
                    detalhes: null,
                    categoria: { nome: "Peixes" },
                },
                {
                    id: 6,
                    nome: "Ração Premium",
                    preco_centavos: 5000,
                    desconto_percentual: 10,
                    estoque: 8,
                    descricao: "Ração para cães",
                    detalhes: null,
                    categoria: { nome: "Cães" },
                },
                {
                    id: 7,
                    nome: "Racao Economica",
                    preco_centavos: 3000,
                    desconto_percentual: 10,
                    estoque: 6,
                    descricao: "Alimento seco",
                    detalhes: null,
                    categoria: { nome: "Cães" },
                },
            ]);

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.buscar_produtos({
                termoDeBusca: "racao",
                apenasPromocoes: true,
            })) as {
                produtos: Array<{ nome: string; desconto_percentual?: number }>;
                totalEncontrado: number;
                temMais: boolean;
            };

            expect(resultado.totalEncontrado).toBe(2);
            expect(resultado.temMais).toBe(false);
            expect(resultado.produtos.map((produto) => produto.nome)).toEqual([
                "Ração Premium",
                "Racao Economica",
            ]);
        });

        it("recusa busca sem termoDeBusca e sem apenasPromocoes", async () => {
            const { executores } = criarFerramentas([]);

            await expect(executores.buscar_produtos({})).rejects.toThrow();
            expect(mocks.prisma.produto.findMany).not.toHaveBeenCalled();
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

        it("consulta apenas os pedidos do cliente logado e devolve o resumo pago exato", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([criarPedidoDoBanco(7)]);
            mocks.prisma.pedido.count.mockResolvedValue(1);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _count: { _all: 1 },
                _sum: {
                    total_centavos: 5000,
                    frete_centavos: 1000,
                    desconto_cupom_centavos: 500,
                },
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
                resumo: {
                    quantidade_pedidos_pagos: number;
                    total_pago_formatado: string;
                    total_frete_pago_formatado: string;
                    total_desconto_cupom_formatado: string;
                };
            };

            expect(mocks.prisma.pedido.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        usuario: { clerk_id: "user_123" },
                        OR: [
                            { status: "PAGO" },
                            { status: "PENDENTE", criado_em: { gte: expect.any(Date) } },
                        ],
                    },
                    skip: 0,
                    take: 6,
                })
            );
            expect(mocks.prisma.pedido.aggregate).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        usuario: { clerk_id: "user_123" },
                        status: "PAGO",
                    },
                    _count: { _all: true },
                    _sum: {
                        total_centavos: true,
                        frete_centavos: true,
                        desconto_cupom_centavos: true,
                    },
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
            expect(resultado.resumo.quantidade_pedidos_pagos).toBe(1);
            expect(normalizarEspacos(resultado.resumo.total_pago_formatado)).toBe("R$ 50,00");
            expect(normalizarEspacos(resultado.resumo.total_frete_pago_formatado)).toBe("R$ 10,00");
            expect(normalizarEspacos(resultado.resumo.total_desconto_cupom_formatado)).toBe(
                "R$ 5,00"
            );
        });

        it("retorna entrega e frete formatado (pago ou grátis) quando registrados no pedido", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([
                criarPedidoDoBanco(10, {
                    frete_centavos: 1500,
                    desconto_cupom_centavos: 500,
                    codigo_cupom: "PET10",
                    cidade_entrega: "Ilha Comprida",
                    uf_entrega: "SP",
                }),
                criarPedidoDoBanco(9, {
                    frete_centavos: 0,
                    cidade_entrega: "São José dos Pinhais",
                    uf_entrega: "PR",
                }),
                criarPedidoDoBanco(8),
            ]);
            mocks.prisma.pedido.count.mockResolvedValue(3);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _sum: { total_centavos: 15000 },
            });

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.consultar_pedidos({})) as {
                pedidos: Array<{
                    id: number;
                    entrega?: string;
                    frete_formatado?: string;
                    cupom?: string;
                    desconto_cupom_formatado?: string;
                }>;
            };

            expect(resultado.pedidos[0].entrega).toBe("Ilha Comprida - SP");
            expect(normalizarEspacos(resultado.pedidos[0].frete_formatado ?? "")).toBe("R$ 15,00");
            expect(resultado.pedidos[0].cupom).toBe("PET10");
            expect(normalizarEspacos(resultado.pedidos[0].desconto_cupom_formatado ?? "")).toBe(
                "-R$ 5,00"
            );
            expect(resultado.pedidos[1].entrega).toBe("São José dos Pinhais - PR");
            expect(resultado.pedidos[1].frete_formatado).toBe("Grátis");
            expect(resultado.pedidos[1]).not.toHaveProperty("cupom");
            expect(resultado.pedidos[2]).not.toHaveProperty("entrega");
            expect(resultado.pedidos[2]).not.toHaveProperty("frete_formatado");
        });

        it("inclui status_entrega legível apenas para pedidos pagos", async () => {
            mocks.auth.mockResolvedValue({ userId: "user_123" });
            mocks.prisma.pedido.findMany.mockResolvedValue([
                criarPedidoDoBanco(11, {
                    status: "PAGO",
                    status_entrega: "EM_SEPARACAO",
                }),
                criarPedidoDoBanco(12, {
                    status: "PENDENTE",
                    status_entrega: "AGUARDANDO_ENVIO",
                }),
            ]);
            mocks.prisma.pedido.count.mockResolvedValue(2);
            mocks.prisma.pedido.aggregate.mockResolvedValue({
                _sum: { total_centavos: 5000 },
            });

            const { executores } = criarFerramentas([]);
            const resultado = (await executores.consultar_pedidos({})) as {
                pedidos: Array<{ id: number; status_entrega?: string }>;
            };

            expect(resultado.pedidos[0].status_entrega).toBe("Em separação");
            expect(resultado.pedidos[1].status_entrega).toBeUndefined();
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
            expect(mocks.prisma.produto.findUnique).toHaveBeenCalledWith(
                expect.objectContaining({ where: { id: 1, ativo: true } })
            );
        });

        it("recusa adicionar produto inativo ou inexistente", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue(null);

            const { executores } = criarFerramentas([]);
            const resultado = await executores.adicionar_ao_carrinho({
                produtoId: 99,
                quantidade: 1,
            });

            expect(mocks.prisma.produto.findUnique).toHaveBeenCalledWith(
                expect.objectContaining({ where: { id: 99, ativo: true } })
            );
            expect(resultado).toEqual({
                ok: false,
                erro: "Produto não encontrado.",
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
                { id: 1, nome: "Ração", preco_centavos: 5000, desconto_percentual: 0 },
                { id: 2, nome: "Coleira", preco_centavos: 2500, desconto_percentual: 0 },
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

        it("aplica desconto percentual ao calcular unitário, subtotal e total do carrinho", async () => {
            mocks.prisma.produto.findMany.mockResolvedValue([
                { id: 1, nome: "Ração", preco_centavos: 5000, desconto_percentual: 20 },
                { id: 2, nome: "Coleira", preco_centavos: 2500, desconto_percentual: 0 },
            ]);

            const { executores } = criarFerramentas([
                { produtoId: 1, quantidade: 2 },
                { produtoId: 2, quantidade: 1 },
            ]);
            const resultado = (await executores.ver_carrinho({})) as {
                itens: Array<{
                    preco_unitario_formatado: string;
                    subtotal_formatado: string;
                }>;
                total_formatado: string;
            };

            expect(normalizarEspacos(resultado.itens[0].preco_unitario_formatado)).toBe("R$ 39,99");
            expect(normalizarEspacos(resultado.itens[0].subtotal_formatado)).toBe("R$ 79,98");
            expect(normalizarEspacos(resultado.total_formatado)).toBe("R$ 104,98");
            expect(mocks.prisma.produto.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: { in: [1, 2] }, ativo: true },
                })
            );
        });

        it("mantém o snapshot do carrinho atualizado entre ferramentas no mesmo turno", async () => {
            mocks.prisma.produto.findUnique.mockResolvedValue({
                id: 10,
                nome: "Bolinha",
                estoque: 5,
            });
            mocks.prisma.produto.findMany.mockResolvedValue([
                { id: 10, nome: "Bolinha", preco_centavos: 1500, desconto_percentual: 0 },
            ]);

            const { executores } = criarFerramentas([]);

            const resultadoAdicao = (await executores.adicionar_ao_carrinho({
                produtoId: 10,
                quantidade: 2,
            })) as { ok: boolean };
            expect(resultadoAdicao.ok).toBe(true);

            const resultadoCarrinho = (await executores.ver_carrinho({})) as {
                itens: Array<{ produtoId: number; quantidade: number }>;
                total_formatado: string;
            };
            expect(resultadoCarrinho.itens).toEqual([
                expect.objectContaining({ produtoId: 10, quantidade: 2 }),
            ]);
            expect(normalizarEspacos(resultadoCarrinho.total_formatado)).toBe("R$ 30,00");

            const resultadoRemocao = (await executores.remover_do_carrinho({
                produtoId: 10,
            })) as { ok: boolean };
            expect(resultadoRemocao.ok).toBe(true);

            const carrinhoAposRemocao = (await executores.ver_carrinho({})) as {
                carrinho_vazio?: boolean;
            };
            expect(carrinhoAposRemocao.carrinho_vazio).toBe(true);
        });
    });
});
