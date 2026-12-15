"use server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { type StatusEntrega, validarStatusEntrega } from "@/lib/utils/entrega";

import { usuarioPossuiPermissaoDeAdmin } from "./verificar-admin";

interface ParametrosAtualizarEntrega {
    pedidoId: number;
    statusEntrega: StatusEntrega;
}

export type ResultadoAtualizarEntrega =
    | { sucesso: true; alterado: boolean; statusEntrega: StatusEntrega }
    | { sucesso: false; erro: string };

export async function atualizarStatusEntregaPedido({
    pedidoId,
    statusEntrega,
}: ParametrosAtualizarEntrega): Promise<ResultadoAtualizarEntrega> {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        return { sucesso: false, erro: "Pedido inválido." };
    }

    if (!validarStatusEntrega(statusEntrega)) {
        return { sucesso: false, erro: "Status de entrega inválido." };
    }

    try {
        const pedidoAtual = await prisma.pedido.findUnique({
            where: { id: pedidoId },
            select: {
                id: true,
                status: true,
                status_entrega: true,
            },
        });

        if (!pedidoAtual) {
            return { sucesso: false, erro: "Pedido não encontrado." };
        }

        if (pedidoAtual.status !== "PAGO") {
            return {
                sucesso: false,
                erro: "Só é possível atualizar a entrega de pedidos pagos.",
            };
        }

        if (pedidoAtual.status_entrega === statusEntrega) {
            return {
                sucesso: true,
                alterado: false,
                statusEntrega,
            };
        }

        await prisma.pedido.update({
            where: { id: pedidoId },
            data: { status_entrega: statusEntrega },
        });

        return {
            sucesso: true,
            alterado: true,
            statusEntrega,
        };
    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2025") {
            return { sucesso: false, erro: "Pedido não encontrado." };
        }

        console.error("Erro ao atualizar status de entrega do pedido:", erro);
        return {
            sucesso: false,
            erro: "Não foi possível atualizar o status de entrega. Tente novamente.",
        };
    }
}
