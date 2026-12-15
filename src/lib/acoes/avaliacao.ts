"use server";

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";

const DIAS_LIMITE_PARA_AVALIAR = 7;
const TAMANHO_MAXIMO_COMENTARIO_AVALIACAO = 1000;

interface DadosCriarAvaliacao {
    produtoId: number;
    nota: number;
    comentario: string;
}

type ResultadoCriarAvaliacao =
    | { sucesso: true }
    | { sucesso: false; erro: string };

function calcularDataLimiteParaAvaliacao(dataAtual: Date): Date {
    const dataLimite = new Date(dataAtual);
    dataLimite.setDate(dataLimite.getDate() - DIAS_LIMITE_PARA_AVALIAR);
    return dataLimite;
}

function validarDadosDaAvaliacao(dados: DadosCriarAvaliacao): string | null {
    if (!Number.isInteger(dados.produtoId) || dados.produtoId <= 0) {
        return "Produto inválido.";
    }

    if (!Number.isInteger(dados.nota) || dados.nota < 1 || dados.nota > 5) {
        return "Selecione uma nota de 1 a 5.";
    }

    if (dados.comentario.length > TAMANHO_MAXIMO_COMENTARIO_AVALIACAO) {
        return `O comentário deve ter no máximo ${TAMANHO_MAXIMO_COMENTARIO_AVALIACAO} caracteres.`;
    }

    return null;
}

export async function buscarPedidoElegivelParaAvaliacao(
    produtoId: number
): Promise<number | null> {
    if (!Number.isInteger(produtoId) || produtoId <= 0) {
        return null;
    }

    // Com cacheComponents ativo no Next.js 16, connection() marca a execução como dinâmica antes de ler new Date().
    // Fica fora do try: na pré-renderização ela é interrompida de propósito, e o catch registraria isso como erro.
    await connection();

    try {
        const { userId: idDoUsuarioNoClerk } = await auth();
        if (!idDoUsuarioNoClerk) {
            return null;
        }

        const dataLimiteParaAvaliacao = calcularDataLimiteParaAvaliacao(new Date());

        const usuario = await prisma.usuario.findUnique({
            where: { clerk_id: idDoUsuarioNoClerk },
            select: { id: true },
        });

        if (!usuario) {
            return null;
        }

        const pedidoElegivel = await prisma.pedido.findFirst({
            where: {
                usuario_id: usuario.id,
                status: "PAGO",
                criado_em: { gte: dataLimiteParaAvaliacao },
                itens_pedido: {
                    some: { produto_id: produtoId },
                },
                avaliacoes: {
                    none: { produto_id: produtoId },
                },
            },
            orderBy: { criado_em: "desc" },
            select: { id: true },
        });

        return pedidoElegivel?.id ?? null;
    } catch (erro) {
        console.error("Erro ao verificar elegibilidade para avaliação:", erro);
        return null;
    }
}

export async function criarAvaliacao(
    dados: DadosCriarAvaliacao
): Promise<ResultadoCriarAvaliacao> {
    try {
        if (!dados || typeof dados.comentario !== "string") {
            return { sucesso: false, erro: "Dados da avaliação inválidos." };
        }

        const comentarioNormalizado = dados.comentario.trim();
        const erroDeValidacao = validarDadosDaAvaliacao({
            ...dados,
            comentario: comentarioNormalizado,
        });

        if (erroDeValidacao) {
            return { sucesso: false, erro: erroDeValidacao };
        }

        const { userId: idDoUsuarioNoClerk } = await auth();
        if (!idDoUsuarioNoClerk) {
            return {
                sucesso: false,
                erro: "Faça login para avaliar este produto.",
            };
        }

        await connection();
        const dataLimiteParaAvaliacao = calcularDataLimiteParaAvaliacao(new Date());

        const usuario = await prisma.usuario.findUnique({
            where: { clerk_id: idDoUsuarioNoClerk },
            select: { id: true },
        });

        if (!usuario) {
            return {
                sucesso: false,
                erro: "Usuário não encontrado.",
            };
        }

        const pedidoElegivel = await prisma.pedido.findFirst({
            where: {
                usuario_id: usuario.id,
                status: "PAGO",
                criado_em: { gte: dataLimiteParaAvaliacao },
                itens_pedido: {
                    some: { produto_id: dados.produtoId },
                },
                avaliacoes: {
                    none: { produto_id: dados.produtoId },
                },
            },
            orderBy: { criado_em: "desc" },
            select: { id: true },
        });

        if (!pedidoElegivel) {
            return {
                sucesso: false,
                erro: "Você só pode avaliar este produto se tiver uma compra paga dele nos últimos 7 dias e ainda não avaliada.",
            };
        }

        await prisma.avaliacao.create({
            data: {
                nota: dados.nota,
                comentario: comentarioNormalizado || null,
                usuario_id: usuario.id,
                produto_id: dados.produtoId,
                pedido_id: pedidoElegivel.id,
            },
        });

        updateTag(`avaliacoes-produto-${dados.produtoId}`);

        return { sucesso: true };
    } catch (erro) {
        const codigoDoErro = (erro as { code?: string }).code;
        if (codigoDoErro === "P2002") {
            return {
                sucesso: false,
                erro: "Você já avaliou este produto para essa compra.",
            };
        }

        console.error("Erro ao criar avaliação:", erro);
        return {
            sucesso: false,
            erro: "Não foi possível salvar sua avaliação. Tente novamente.",
        };
    }
}
