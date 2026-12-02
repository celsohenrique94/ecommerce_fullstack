import { cacheLife, cacheTag } from 'next/cache';

import { prisma } from '@/lib/prisma';

// Catálogo público: produtos desativados pela administração não devem aparecer.
// Produtos ativos sem estoque continuam visíveis, mas não podem ser comprados.
export async function buscarProdutos() {
    'use cache'
    cacheLife('hours');
    cacheTag('produtos');
    return await prisma.produto.findMany({
        where: { ativo: true },
        orderBy: { nome: 'asc' }
    });
}

export async function buscarProdutoPorSlug(slug: string) {
    'use cache';
    cacheLife('hours');
    cacheTag('produto')
    return await prisma.produto.findFirst({
        where: { slug, ativo: true },
    });
}

// A administração precisa enxergar também os produtos inativos para reativá-los.
export async function buscarProdutosParaAdministracao() {
    'use cache'
    cacheLife('hours');
    cacheTag('produtos');
    return await prisma.produto.findMany({
        orderBy: { nome: 'asc' }
    });
}
