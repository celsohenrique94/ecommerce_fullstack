import { auth } from "@clerk/nextjs/server";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { LIMITE_DE_PEDIDOS_POR_PAGINA } from "@/lib/agente/limites";
import { prisma } from "@/lib/prisma";
import { obterRotuloStatusEntrega } from "@/lib/utils/entrega";
import { formatarData, formatarValor } from "@/lib/utils/formatar";

import type { FerramentaDoAgente } from "./tipos";

// Mesmo fuso usado por formatarData (America/Sao_Paulo).
const FUSO_HORARIO_DE_SAO_PAULO = "-03:00";
const VINTE_E_QUATRO_HORAS_EM_MS = 24 * 60 * 60 * 1000;

const argumentosDaConsulta = z
    .object({
        dataInicio: z.iso.date().optional(),
        dataFim: z.iso.date().optional(),
        pagina: z.number().int().min(0).max(100).optional(),
    })
    .refine(
        (argumentos) =>
            !argumentos.dataInicio ||
            !argumentos.dataFim ||
            argumentos.dataInicio <= argumentos.dataFim,
        {
            message: "A data inicial deve ser anterior ou igual à data final.",
            path: ["dataFim"],
        }
    );

function montarFiltrosDosPedidos(
    clerkIdDoCliente: string,
    dataInicio?: string,
    dataFim?: string
): {
    filtroDosPedidos: Prisma.pedidoWhereInput;
    filtroPedidosPagos: Prisma.pedidoWhereInput;
} {
    const dataLimitePedidosPendentes = new Date(Date.now() - VINTE_E_QUATRO_HORAS_EM_MS);
    let filtroDeData: Prisma.DateTimeFilter<"pedido"> | undefined;

    if (dataInicio || dataFim) {
        filtroDeData = {};

        if (dataInicio) {
            filtroDeData.gte = new Date(
                `${dataInicio}T00:00:00.000${FUSO_HORARIO_DE_SAO_PAULO}`
            );
        }

        if (dataFim) {
            // 23:59:59.999 garante que o dia final entre inteiro no filtro.
            filtroDeData.lte = new Date(
                `${dataFim}T23:59:59.999${FUSO_HORARIO_DE_SAO_PAULO}`
            );
        }
    }

    // Mesma regra da tela /meus-pedidos: oculta pendentes com mais de 24h (sessão Stripe já expirou).
    const filtroDosPedidos: Prisma.pedidoWhereInput = {
        usuario: { clerk_id: clerkIdDoCliente },
        OR: [
            { status: "PAGO" },
            { status: "PENDENTE", criado_em: { gte: dataLimitePedidosPendentes } },
        ],
        ...(filtroDeData ? { criado_em: filtroDeData } : {}),
    };

    const filtroPedidosPagos: Prisma.pedidoWhereInput = {
        usuario: { clerk_id: clerkIdDoCliente },
        status: "PAGO",
        ...(filtroDeData ? { criado_em: filtroDeData } : {}),
    };

    return { filtroDosPedidos, filtroPedidosPagos };
}

export async function consultarMeusPedidosNoBanco(argumentosBrutos: unknown = {}) {
    const { dataInicio, dataFim, pagina = 0 } = argumentosDaConsulta.parse(argumentosBrutos);

    try {
        const { userId: clerkIdDoCliente } = await auth();

        if (!clerkIdDoCliente) {
            return { erro: "O cliente não está logado. Peça para ele entrar na conta." };
        }

        const { filtroDosPedidos, filtroPedidosPagos } = montarFiltrosDosPedidos(
            clerkIdDoCliente,
            dataInicio,
            dataFim
        );

        // Traz a página, o total e a soma exata dos pagos no banco em paralelo.
        const [pedidosDoCliente, totalDePedidos, totalPagoAgregado] = await Promise.all([
            prisma.pedido.findMany({
                where: filtroDosPedidos,
                orderBy: { criado_em: "desc" },
                skip: pagina * LIMITE_DE_PEDIDOS_POR_PAGINA,
                take: LIMITE_DE_PEDIDOS_POR_PAGINA,
                select: {
                    id: true,
                    status: true,
                    status_entrega: true,
                    total_centavos: true,
                    frete_centavos: true,
                    desconto_cupom_centavos: true,
                    codigo_cupom: true,
                    cidade_entrega: true,
                    uf_entrega: true,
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
            }),
            prisma.pedido.count({ where: filtroDosPedidos }),
            prisma.pedido.aggregate({
                where: filtroPedidosPagos,
                _count: { _all: true },
                _sum: {
                    total_centavos: true,
                    frete_centavos: true,
                    desconto_cupom_centavos: true,
                },
            }),
        ]);

        const pedidosFormatados = pedidosDoCliente.map((pedido) => ({
            id: pedido.id,
            status: pedido.status,
            ...(pedido.status === "PAGO" && pedido.status_entrega
                ? { status_entrega: obterRotuloStatusEntrega(pedido.status_entrega) }
                : {}),
            total_formatado: formatarValor(pedido.total_centavos / 100),
            ...(pedido.cidade_entrega && pedido.uf_entrega
                ? {
                      entrega: `${pedido.cidade_entrega} - ${pedido.uf_entrega}`,
                      frete_formatado:
                          pedido.frete_centavos === 0
                              ? "Grátis"
                              : formatarValor(pedido.frete_centavos / 100),
                  }
                : {}),
            ...(pedido.codigo_cupom && pedido.desconto_cupom_centavos > 0
                ? {
                      cupom: pedido.codigo_cupom,
                      desconto_cupom_formatado: `-${formatarValor(
                          pedido.desconto_cupom_centavos / 100
                      )}`,
                  }
                : {}),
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

        const totalPagoEmCentavos = totalPagoAgregado._sum.total_centavos ?? 0;
        const totalFretePagoEmCentavos = totalPagoAgregado._sum.frete_centavos ?? 0;
        const totalDescontoCupomEmCentavos =
            totalPagoAgregado._sum.desconto_cupom_centavos ?? 0;

        return {
            pedidos: pedidosFormatados,
            totalDePedidos,
            temMais:
                pagina * LIMITE_DE_PEDIDOS_POR_PAGINA + pedidosFormatados.length <
                totalDePedidos,
            resumo: {
                // Totais exatos somados pelo banco sobre todos os pedidos pagos do filtro (não só desta página).
                quantidade_pedidos_pagos: totalPagoAgregado._count?._all ?? 0,
                total_pago_formatado: formatarValor(totalPagoEmCentavos / 100),
                total_frete_pago_formatado: formatarValor(totalFretePagoEmCentavos / 100),
                total_desconto_cupom_formatado: formatarValor(
                    totalDescontoCupomEmCentavos / 100
                ),
            },
        };
    } catch (erro) {
        console.error("Erro ao consultar pedidos:", erro);
        throw new Error("Não foi possível consultar os pedidos agora.");
    }
}

export const ferramentaConsultarPedidos: FerramentaDoAgente = {
    definicao: {
        type: "function",
        function: {
            name: "consultar_pedidos",
            description:
                "SEMPRE chame diretamente quando o cliente perguntar sobre pedidos, entregas ou gastos (nunca pergunte antes se está logado; a ferramenta verifica a sessão). Retorna os pedidos mais recentes, paginação e o campo resumo com totais exatos já somados pelo banco para todos os pedidos pagos do filtro.",
            parameters: {
                type: "object",
                properties: {
                    dataInicio: {
                        type: "string",
                        format: "date",
                        description: "Data inicial do filtro, no formato AAAA-MM-DD.",
                    },
                    dataFim: {
                        type: "string",
                        format: "date",
                        description: "Data final do filtro, no formato AAAA-MM-DD.",
                    },
                    pagina: {
                        type: "integer",
                        minimum: 0,
                        description: "Página de resultados, começando em 0.",
                    },
                },
            },
        },
    },

    async executar(argumentosBrutos) {
        return await consultarMeusPedidosNoBanco(argumentosBrutos);
    },
};
