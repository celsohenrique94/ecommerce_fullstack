import { cacheLife, cacheTag } from 'next/cache';

import { prisma } from '@/lib/prisma';

export async function buscarCategorias() {
    'use cache';
    cacheLife('hours');
    cacheTag('categorias');
    return await prisma.categoria.findMany({
        orderBy: { nome: 'asc' },
    });
}