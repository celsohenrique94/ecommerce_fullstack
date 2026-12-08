"use server";

import { auth } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";
import {
    codigoCupomEhValido,
    cupomEstaExpirado,
    normalizarCodigoCupom,
} from "@/lib/utils/cupom";
import { formatarValor } from "@/lib/utils/formatar";

export interface DadosCupomAplicado {
    id: number;
    codigo: string;
    descontoPercentual: number;
    valorMinimoCentavos: number;
}

export type CodigoErroCupom =
    | "CUPOM_INVALIDO"
    | "CUPOM_EXPIRADO"
    | "CUPOM_VALOR_MINIMO"
    | "CUPOM_JA_UTILIZADO"
    | "INDISPONIVEL";

export type ResultadoValidacaoCupom =
    | { sucesso: true; dados: DadosCupomAplicado }
    | { sucesso: false; codigo: CodigoErroCupom; erro: string };

export async function validarCupomParaCarrinho(
    codigoInformado: string,
    subtotalCentavos: number
): Promise<ResultadoValidacaoCupom> {
    if (
        typeof codigoInformado !== "string" ||
        !codigoCupomEhValido(codigoInformado) ||
        !Number.isInteger(subtotalCentavos) ||
        subtotalCentavos <= 0
    ) {
        return {
            sucesso: false,
            codigo: "CUPOM_INVALIDO",
            erro: "Cupom inválido. Verifique o código digitado.",
        };
    }

    const codigoLimpo = normalizarCodigoCupom(codigoInformado);

    try {
        const cupom = await prisma.cupom.findUnique({
            where: { codigo: codigoLimpo },
            select: {
                id: true,
                codigo: true,
                desconto_percentual: true,
                valor_minimo_centavos: true,
                valido_ate: true,
                ativo: true,
            },
        });

        if (!cupom || !cupom.ativo) {
            return {
                sucesso: false,
                codigo: "CUPOM_INVALIDO",
                erro: "Cupom inválido ou inativo.",
            };
        }

        if (cupomEstaExpirado(cupom.valido_ate)) {
            return {
                sucesso: false,
                codigo: "CUPOM_EXPIRADO",
                erro: "Este cupom já expirou.",
            };
        }

        if (subtotalCentavos < cupom.valor_minimo_centavos) {
            return {
                sucesso: false,
                codigo: "CUPOM_VALOR_MINIMO",
                erro: `Este cupom é válido para compras a partir de ${formatarValor(
                    cupom.valor_minimo_centavos / 100
                )}.`,
            };
        }

        const { userId: idUsuarioClerk } = await auth();

        if (idUsuarioClerk) {
            const usoAnterior = await prisma.pedido.findFirst({
                where: {
                    usuario: { clerk_id: idUsuarioClerk },
                    cupom_id: cupom.id,
                    status: { in: ["PAGO", "PENDENTE"] },
                },
                select: { id: true },
            });

            if (usoAnterior) {
                return {
                    sucesso: false,
                    codigo: "CUPOM_JA_UTILIZADO",
                    erro: "Você já utilizou este cupom em outro pedido.",
                };
            }
        }

        return {
            sucesso: true,
            dados: {
                id: cupom.id,
                codigo: cupom.codigo,
                descontoPercentual: cupom.desconto_percentual,
                valorMinimoCentavos: cupom.valor_minimo_centavos,
            },
        };
    } catch (erro) {
        console.error("Erro ao validar cupom:", erro);
        return {
            sucesso: false,
            codigo: "INDISPONIVEL",
            erro: "Não foi possível validar o cupom agora. Tente novamente em instantes.",
        };
    }
}
