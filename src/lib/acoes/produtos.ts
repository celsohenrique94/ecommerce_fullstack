'use server';

import { prisma } from "@/lib/prisma";

export async function buscarProdutosPorId(ids: number[]) {
    return await prisma.produto.findMany({
        where: { id: { in: ids }, ativo: true },
    });
}