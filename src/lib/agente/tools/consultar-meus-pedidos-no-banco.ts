// src/lib/agente/tools/consultar-meus-pedidos-no-banco.ts
import { auth } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";
import { formatarData, formatarValor } from "@/lib/utils/formatar";

import type { FerramentaDoAgente } from "./tipos";

const LIMITE_DE_PEDIDOS_NA_CONSULTA = 6;

export async function consultarMeusPedidosNoBanco() {
    try {
        const { userId: clerkIdDoCliente } = await auth();

        if (!clerkIdDoCliente) {
            return { erro: "O cliente não está logado. Peça para ele entrar na conta." };
        }

        const pedidosDoCliente = await prisma.pedido.findMany({
            where: {
                usuario: { clerk_id: clerkIdDoCliente },
            },
            orderBy: { criado_em: "desc" },
            take: LIMITE_DE_PEDIDOS_NA_CONSULTA,
            select: {
                id: true,
                status: true,
                total_centavos: true,
                criado_em: true,
                itens_pedido: {
                    orderBy: { produto_id: "asc" },
                    select: {
                        quantidade: true,
                        preco_unidade: true,
                        produto: { select: { nome: true } },
                    },
                },
            },
        });

        const pedidosFormatados = pedidosDoCliente.map((pedido) => ({
            id: pedido.id,
            status: pedido.status,
            total_formatado: formatarValor(pedido.total_centavos / 100),
            data_do_pedido: formatarData(pedido.criado_em),
            itens: pedido.itens_pedido.map((itemDoPedido) => ({
                nome: itemDoPedido.produto.nome,
                quantidade: itemDoPedido.quantidade,
                preco_unitario_formatado: formatarValor(itemDoPedido.preco_unidade / 100),
                subtotal_formatado: formatarValor(
                    (itemDoPedido.preco_unidade * itemDoPedido.quantidade) / 100
                ),
            })),
        }));

        return { pedidos: pedidosFormatados };
    } catch (erro) {
        console.error("Erro ao consultar pedidos:", erro);
        throw new Error("Não foi possível consultar os pedidos agora.");
    }
}

export const ferramentaConsultarPedidos: FerramentaDoAgente = {
    // O que o Groq enxerga
    definicao: {
        type: "function",
        function: {
            name: "consultar_pedidos",
            description:
                "Consulta os pedidos mais recentes do cliente que está logado. Use quando o cliente perguntar sobre compras anteriores, status de pedido ou entrega. Não precisa de parâmetros.",
            parameters: {
                type: "object",
                properties: {},
            },
        },
    },

    // O que roda no servidor
    async executar() {
        return await consultarMeusPedidosNoBanco();
    },
};
