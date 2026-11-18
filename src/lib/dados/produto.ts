import { cacheLife, cacheTag } from 'next/cache';

import { prisma } from '@/lib/prisma';

export async function buscarProdutos() {
    'use cache'
    cacheLife('hours');
    cacheTag('produtos');
    return await prisma.produto.findMany({
        orderBy: { nome: 'asc' }
    });
}

export async function buscarProdutoPorSlug(slug: string) {
    'use cache';
    cacheLife('hours');
    cacheTag('produto')
    return await prisma.produto.findUnique({where: { slug }});
}