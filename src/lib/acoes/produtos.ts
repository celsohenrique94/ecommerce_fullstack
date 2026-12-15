"use server";

import { prisma } from "@/lib/prisma";

const MAXIMO_IDS_PRODUTOS = 50;

export async function buscarProdutosPorId(ids: number[]) {
    if (!Array.isArray(ids)) {
        return [];
    }

    const idsValidos = Array.from(
        new Set(
            ids.filter(
                (id): id is number =>
                    typeof id === "number" && Number.isInteger(id) && id > 0
            )
        )
    ).slice(0, MAXIMO_IDS_PRODUTOS);

    if (idsValidos.length === 0) {
        return [];
    }

    try {
        return await prisma.produto.findMany({
            where: { id: { in: idsValidos }, ativo: true },
        });
    } catch (erro) {
        console.error("Erro ao buscar produtos por ID:", erro);
        throw erro;
    }
}
