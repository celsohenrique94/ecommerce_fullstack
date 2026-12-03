import { z } from "zod";

import { prisma } from "@/lib/prisma";

import type { FerramentaDoAgente, ItemDoCarrinhoDoCliente } from "./tipos";

const argumentosDoCarrinho = z.object({
    produtoId: z.number().int().positive(),
    quantidade: z.number().int().min(1).max(20),
});

export function criarFerramentaAdicionarAoCarrinho(
    itensDoCarrinho: ItemDoCarrinhoDoCliente[]
): FerramentaDoAgente {
    return {
        definicao: {
            type: "function",
            function: {
                name: "adicionar_ao_carrinho",
                description:
                    "Adiciona um produto ao carrinho do cliente. Use SOMENTE depois que o cliente confirmar que quer o item. O produtoId deve ser o id exato retornado por buscar_produtos ou ver_carrinho.",
                parameters: {
                    type: "object",
                    properties: {
                        produtoId: {
                            type: "integer",
                            description: "ID exato do produto, vindo da busca ou do carrinho.",
                        },
                        quantidade: {
                            type: "integer",
                            description:
                                "Quantidade desejada. Se o cliente não disse, pergunte antes.",
                        },
                    },
                    required: ["produtoId", "quantidade"],
                },
            },
        },

        async executar(argumentosBrutos) {
            const { produtoId, quantidade } = argumentosDoCarrinho.parse(argumentosBrutos);

            const produto = await prisma.produto.findUnique({
                where: { id: produtoId },
                select: { id: true, nome: true, estoque: true },
            });

            if (!produto) {
                return { ok: false, erro: "Produto não encontrado." };
            }

            const itemJaEstaNoCarrinho = itensDoCarrinho.some(
                (itemDoCarrinho) => itemDoCarrinho.produtoId === produtoId
            );

            if (itemJaEstaNoCarrinho) {
                return {
                    ok: false,
                    produto: produto.nome,
                    mensagem:
                        "Este produto já está no carrinho do cliente. Avise que ele já foi adicionado e não repita a ação.",
                };
            }

            if (produto.estoque < quantidade) {
                return {
                    ok: false,
                    erro: `Só temos ${produto.estoque} unidade(s) em estoque.`,
                };
            }

            return {
                ok: true,
                produto: produto.nome,
                quantidade,
                // Lido pela rota (não pelo modelo) para avisar o navegador:
                acaoParaONavegador: {
                    tipo: "adicionar_ao_carrinho",
                    produtoId: produto.id,
                    quantidade,
                },
            };
        },
    };
}
