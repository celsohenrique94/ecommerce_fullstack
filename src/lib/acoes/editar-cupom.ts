"use server";

import { updateTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
    codigoCupomEhValido,
    converterDataFimDoDiaSaoPaulo,
    descontoCupomEhValido,
    formatarDataParaInputDate,
    MENSAGEM_CODIGO_CUPOM_INVALIDO,
    MENSAGEM_DATA_VALIDADE_INVALIDA,
    MENSAGEM_DESCONTO_CUPOM_INVALIDO,
    MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
    normalizarCodigoCupom,
    valorMinimoCupomEhValido,
} from "@/lib/utils/cupom";

import { usuarioLogadoEhAdministrador } from "./verificar-admin";

export interface DadosCupomEditavel {
    id: number;
    codigo: string;
    desconto_percentual: number;
    valor_minimo_centavos: number;
    valido_ate: string | null;
    ativo: boolean;
}

interface ParametrosEditarCupom {
    cupomSelecionado: DadosCupomEditavel;
}

interface CamposAlterados {
    codigo?: string;
    desconto_percentual?: number;
    valor_minimo_centavos?: number;
    valido_ate?: Date | null;
    ativo?: boolean;
}

export async function EditarRegistroCupom({ cupomSelecionado }: ParametrosEditarCupom) {
    if (!(await usuarioLogadoEhAdministrador())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        if (!Number.isInteger(cupomSelecionado.id) || cupomSelecionado.id <= 0) {
            return { sucesso: false, erro: "Cupom não encontrado." };
        }

        const codigoLimpo = normalizarCodigoCupom(cupomSelecionado.codigo);
        const dataValidadeTexto = cupomSelecionado.valido_ate?.trim() ?? "";

        if (!codigoCupomEhValido(codigoLimpo)) {
            return {
                sucesso: false,
                campo: "codigo",
                erro: MENSAGEM_CODIGO_CUPOM_INVALIDO,
            };
        }

        if (!descontoCupomEhValido(cupomSelecionado.desconto_percentual)) {
            return {
                sucesso: false,
                campo: "desconto_percentual",
                erro: MENSAGEM_DESCONTO_CUPOM_INVALIDO,
            };
        }

        if (!valorMinimoCupomEhValido(cupomSelecionado.valor_minimo_centavos)) {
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

        const cupomAtualNoBanco = await prisma.cupom.findUnique({
            where: { id: cupomSelecionado.id },
        });

        if (!cupomAtualNoBanco) {
            return { sucesso: false, erro: "Cupom não encontrado." };
        }

        const camposAlterados: CamposAlterados = {};

        if (codigoLimpo !== cupomAtualNoBanco.codigo) {
            camposAlterados.codigo = codigoLimpo;
        }
        if (cupomSelecionado.desconto_percentual !== cupomAtualNoBanco.desconto_percentual) {
            camposAlterados.desconto_percentual = cupomSelecionado.desconto_percentual;
        }
        if (cupomSelecionado.valor_minimo_centavos !== cupomAtualNoBanco.valor_minimo_centavos) {
            camposAlterados.valor_minimo_centavos = cupomSelecionado.valor_minimo_centavos;
        }
        if (dataValidadeTexto !== formatarDataParaInputDate(cupomAtualNoBanco.valido_ate)) {
            camposAlterados.valido_ate = validoAte;
        }
        if (cupomSelecionado.ativo !== cupomAtualNoBanco.ativo) {
            camposAlterados.ativo = cupomSelecionado.ativo;
        }

        if (Object.keys(camposAlterados).length === 0) {
            return { sucesso: true, alterado: false, erro: "Nenhuma alteração foi feita." };
        }

        const cupomAtualizado = await prisma.cupom.update({
            where: { id: cupomSelecionado.id },
            data: camposAlterados,
        });

        updateTag("cupons");

        return { sucesso: true, alterado: true, cupom: cupomAtualizado };
    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError) {
            if (erro.code === "P2002") {
                return {
                    sucesso: false,
                    campo: "codigo",
                    erro: "Já existe um cupom cadastrado com esse código. Escolha outro.",
                };
            }

            if (erro.code === "P2025") {
                return { sucesso: false, erro: "Cupom não encontrado." };
            }
        }

        console.error("Erro ao atualizar cupom:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao atualizar o cupom. Tente novamente.",
        };
    }
}
