"use server";

import { updateTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
    codigoCupomEhValido,
    converterDataFimDoDiaSaoPaulo,
    descontoCupomEhValido,
    MENSAGEM_CODIGO_CUPOM_INVALIDO,
    MENSAGEM_DATA_VALIDADE_INVALIDA,
    MENSAGEM_DESCONTO_CUPOM_INVALIDO,
    MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
    normalizarCodigoCupom,
    valorMinimoCupomEhValido,
} from "@/lib/utils/cupom";

import { usuarioLogadoEhAdministrador } from "./verificar-admin";

export interface DadosNovoCupom {
    codigo: string;
    desconto_percentual: number;
    valor_minimo_centavos?: number;
    valido_ate?: string | null;
    ativo?: boolean;
}

interface InserirCupomNoBancoParams {
    novoCupom: DadosNovoCupom;
}

export async function inserirCupomNoBanco({ novoCupom }: InserirCupomNoBancoParams) {
    if (!(await usuarioLogadoEhAdministrador())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        const codigoLimpo = normalizarCodigoCupom(novoCupom.codigo);
        const valorMinimoCentavos = novoCupom.valor_minimo_centavos ?? 0;
        const dataValidadeTexto = novoCupom.valido_ate?.trim() ?? "";

        if (!codigoCupomEhValido(codigoLimpo)) {
            return {
                sucesso: false,
                campo: "codigo",
                erro: MENSAGEM_CODIGO_CUPOM_INVALIDO,
            };
        }

        if (!descontoCupomEhValido(novoCupom.desconto_percentual)) {
            return {
                sucesso: false,
                campo: "desconto_percentual",
                erro: MENSAGEM_DESCONTO_CUPOM_INVALIDO,
            };
        }

        if (!valorMinimoCupomEhValido(valorMinimoCentavos)) {
            return {
                sucesso: false,
                campo: "valor_minimo_centavos",
                erro: MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
            };
        }

        let validoAte: Date | null = null;
        if (dataValidadeTexto !== "") {
            validoAte = converterDataFimDoDiaSaoPaulo(dataValidadeTexto);
            if (!validoAte) {
                return {
                    sucesso: false,
                    campo: "valido_ate",
                    erro: MENSAGEM_DATA_VALIDADE_INVALIDA,
                };
            }
        }

        const cupomCriado = await prisma.cupom.create({
            data: {
                codigo: codigoLimpo,
                desconto_percentual: novoCupom.desconto_percentual,
                valor_minimo_centavos: valorMinimoCentavos,
                valido_ate: validoAte,
                ativo: novoCupom.ativo ?? true,
            },
        });

        updateTag("cupons");
        return { sucesso: true, cupom: cupomCriado };
    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
            return {
                sucesso: false,
                campo: "codigo",
                erro: "Já existe um cupom cadastrado com esse código. Escolha outro.",
            };
        }

        console.error("Erro ao inserir cupom:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao salvar o cupom. Tente novamente.",
        };
    }
}
