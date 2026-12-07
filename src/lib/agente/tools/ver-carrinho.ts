import { prisma } from "@/lib/prisma";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto } from "@/lib/utils/preco";

import type { FerramentaDoAgente, ItemDoCarrinhoDoCliente } from "./tipos";

export function criarFerramentaVerCarrinho(
    itensDoCarrinho: ItemDoCarrinhoDoCliente[]
): FerramentaDoAgente {
    return {
        definicao: {
            type: "function",
            function: {
                name: "ver_carrinho",
                description:
                    "Mostra o carrinho atual do cliente com itens, quantidades, subtotais e total. Use sempre que o cliente perguntar o que tem no carrinho ou o valor total. Não precisa de parâmetros.",
                parameters: {
                    type: "object",
                    properties: {},
                },
            },
        },

        async executar() {
            if (itensDoCarrinho.length === 0) {
                return {
                    carrinho_vazio: true,
                    mensagem: "O carrinho do cliente está vazio.",
                };
            }

            const produtosDoCarrinho = await prisma.produto.findMany({
                where: {
                    id: { in: itensDoCarrinho.map((item) => item.produtoId) },
                    ativo: true,
                },
                select: {
                    id: true,
                    nome: true,
                    preco_centavos: true,
                    desconto_percentual: true,
                },
            });

            const produtosPorId = new Map(
                produtosDoCarrinho.map((produto) => [produto.id, produto])
            );

            let totalEmCentavos = 0;
            const itensFormatados = [];

            for (const itemDoCarrinho of itensDoCarrinho) {
                const produto = produtosPorId.get(itemDoCarrinho.produtoId);

                if (!produto) continue;

                const precoUnitarioCentavos = calcularPrecoComDesconto(
                    produto.preco_centavos,
                    produto.desconto_percentual
                );
                const subtotalEmCentavos =
                    precoUnitarioCentavos * itemDoCarrinho.quantidade;

                totalEmCentavos += subtotalEmCentavos;

                itensFormatados.push({
                    produtoId: produto.id,
                    nome: produto.nome,
                    quantidade: itemDoCarrinho.quantidade,
                    preco_unitario_formatado: formatarValor(precoUnitarioCentavos / 100),
                    subtotal_formatado: formatarValor(subtotalEmCentavos / 100),
                });
            }

            if (itensFormatados.length === 0) {
                return {
                    carrinho_vazio: true,
                    mensagem: "O carrinho do cliente está vazio.",
                };
            }

            return {
                itens: itensFormatados,
                total_formatado: formatarValor(totalEmCentavos / 100),
            };
        },
    };
}
