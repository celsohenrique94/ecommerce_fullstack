import { Suspense } from 'react'

import { connection } from 'next/server'

import { buscarCategorias } from '@/lib/dados/categoria'
import { buscarProdutos } from '@/lib/dados/produto'

import { CatalogoProduto } from './_components/CatalogoProduto'
import { SkeletonCatalogoProduto } from './_components/SkeletonCatalogoProduto'

async function ListaProdutosCategoria() {
    // Mantém o catálogo na renderização dinâmica para o filtro ser lido da URL no cliente.
    await connection();

    const [categorias, produtos] = await Promise.all([
        buscarCategorias(),
        buscarProdutos(),
    ]);

    return <CatalogoProduto
                produtos={produtos} 
                categorias={categorias}/>
}

export default function ConteudoPaginaProdutos() {
    return (
        <div>
            <main className="pt-5">
                <Suspense fallback={<SkeletonCatalogoProduto/>}>
                    <ListaProdutosCategoria/>
                </Suspense>
            </main>
        </div>   
    )
}
