import { Suspense } from 'react'

import { buscarProdutoPorSlug } from '@/lib/dados/produto'

import { PainelProduto } from './_components/PainelProduto'
import { SkeletonProduto } from './_components/SkeletonProduto'

import './_style/produto-id.css'

async function ConteudoProduto({
        params,
    }: {
        params: Promise<{ slug: string }>;
    }) {
        const { slug } = await params;
        const produto = await buscarProdutoPorSlug(slug)

        const informacoesProduto = produto?.detalhes as Record<string, string>;

    if (!produto) {
        return <p>Produto não encontrado.</p>
    }

    return (
        <PainelProduto 
            produto={produto} 
            informacoesProduto={informacoesProduto}/>
    )
};

export default function DetalhesProduto({params}: {params: Promise<{slug: string}>}) {
    return (
        <Suspense fallback={<SkeletonProduto/>}>
            <ConteudoProduto params={params}/>
        </Suspense>
    );
}
