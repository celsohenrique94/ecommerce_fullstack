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

const LIMITE_PRODUTOS_EM_DESTAQUE = 8;

// Prioriza produtos em promoção (maior desconto, desempate pelo mais recente)
// e completa até o limite com os produtos de maior estoque disponíveis.
export async function buscarProdutosEmDestaque(limite = LIMITE_PRODUTOS_EM_DESTAQUE) {
    'use cache';
    cacheLife('hours');
    cacheTag('produtos');

    const produtosEmPromocao = await prisma.produto.findMany({
        where: {
            ativo: true,
            estoque: { gt: 0 },
            desconto_percentual: { gt: 0 },
        },
        orderBy: [
            { desconto_percentual: 'desc' },
            { criado_em: 'desc' },
        ],
        take: limite,
    });

    const quantidadeFaltante = limite - produtosEmPromocao.length;

    if (quantidadeFaltante <= 0) {
        return produtosEmPromocao;
    }

    const produtosComplementares = await prisma.produto.findMany({
        where: {
            ativo: true,
            estoque: { gt: 0 },
            desconto_percentual: 0,
        },
        orderBy: [
            { estoque: 'desc' },
            { criado_em: 'desc' },
        ],
        take: quantidadeFaltante,
    });

    return [...produtosEmPromocao, ...produtosComplementares];
}
