import { z } from "zod";

import { QUANTIDADE_MAXIMA_POR_ITEM } from "@/lib/agente/limites";
import { prisma } from "@/lib/prisma";

import type { FerramentaDoAgente, ItemDoCarrinhoDoCliente } from "./tipos";

const argumentosDoCarrinho = z.object({
    produtoId: z.number().int().positive(),
    // O estoque é o limite real; o teto aqui só evita estourar o SmallInt.
    quantidade: z.number().int().min(1).max(QUANTIDADE_MAXIMA_POR_ITEM),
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
                            minimum: 1,
                            maximum: QUANTIDADE_MAXIMA_POR_ITEM,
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
                where: { id: produtoId, ativo: true },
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

            // Mantém o snapshot local em sincronia para eventuais próximas voltas de ferramentas neste turno.
            itensDoCarrinho.push({ produtoId: produto.id, quantidade });

            return {
                ok: true,
                produto: produto.nome,
                quantidade,
                // A rota lê este campo para avisar o navegador; o modelo não o vê.
                acaoParaONavegador: {
                    tipo: "adicionar_ao_carrinho",
                    produtoId: produto.id,
                    quantidade,
                },
            };
        },
    };
}
