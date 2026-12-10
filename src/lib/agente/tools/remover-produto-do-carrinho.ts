import { z } from "zod";

import { prisma } from "@/lib/prisma";

import type { FerramentaDoAgente, ItemDoCarrinhoDoCliente } from "./tipos";

const argumentosDaRemocao = z.object({
    produtoId: z.number().int().positive(),
});

export function criarFerramentaRemoverDoCarrinho(
    itensDoCarrinho: ItemDoCarrinhoDoCliente[]
): FerramentaDoAgente {
    return {
        definicao: {
            type: "function",
            function: {
                name: "remover_do_carrinho",
                description:
                    "Remove um produto INTEIRO do carrinho do cliente (não diminui a quantidade). Use apenas depois que o cliente confirmar qual item remover. O produtoId deve ser o id exato retornado por ver_carrinho ou buscar_produtos.",
                parameters: {
                    type: "object",
                    properties: {
                        produtoId: {
                            type: "integer",
                            description: "ID exato do produto que está no carrinho.",
                        },
                    },
                    required: ["produtoId"],
                },
            },
        },

        async executar(argumentosBrutos) {
            const { produtoId } = argumentosDaRemocao.parse(argumentosBrutos);

            const itemEstaNoCarrinho = itensDoCarrinho.some(
                (itemDoCarrinho) => itemDoCarrinho.produtoId === produtoId
            );

            if (!itemEstaNoCarrinho) {
                return { ok: false, erro: "Este produto não está no carrinho do cliente." };
            }

            const produto = await prisma.produto.findUnique({
                where: { id: produtoId },
                select: { nome: true },
            });

            // Mantém o snapshot local em sincronia para eventuais próximas voltas de ferramentas neste turno.
            const indiceNoCarrinho = itensDoCarrinho.findIndex(
                (itemDoCarrinho) => itemDoCarrinho.produtoId === produtoId
            );
            if (indiceNoCarrinho !== -1) {
                itensDoCarrinho.splice(indiceNoCarrinho, 1);
            }

            return {
                ok: true,
                produto: produto?.nome ?? null,
                // A rota lê este campo para avisar o navegador; o modelo não o vê.
                acaoParaONavegador: { tipo: "remover_do_carrinho", produtoId },
            };
        },
    };
}
