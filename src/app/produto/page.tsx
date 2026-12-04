import { Suspense } from 'react'

import { buscarCategorias } from '@/lib/dados/categoria'
import { buscarProdutos } from '@/lib/dados/produto'

import { CatalogoProduto } from './_components/CatalogoProduto'
import { SkeletonCatalogoProduto } from './_components/SkeletonCatalogoProduto'

async function ListaProdutosCategoria( {searchParams}: {searchParams: Promise<{categoria?: string}>} ) {

    const {categoria: slugCategoria} = await searchParams;

    const [categorias, produtos] = await Promise.all([
        buscarCategorias(),
        buscarProdutos(),
    ]);

    const categoriaInicial = categorias.find((categoria) => categoria.slug === slugCategoria)?.id ?? null;

    return <CatalogoProduto
                produtos={produtos} 
                categorias={categorias}
                categoriaInicial={categoriaInicial}/>
}

export default function ConteudoPaginaProdutos( {searchParams}: {searchParams: Promise<{categoria?: string}>} ) {
    return (
        <div>
            <main className="pt-5">
                <Suspense fallback={<SkeletonCatalogoProduto/>}>
                    <ListaProdutosCategoria searchParams={searchParams}/>
                </Suspense>
            </main>
        </div>   
    )
}
