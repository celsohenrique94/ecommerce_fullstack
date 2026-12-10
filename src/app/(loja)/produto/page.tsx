import { Suspense } from 'react'

import { connection } from 'next/server'

import { AvisoDeErro } from '@/components/AvisoDeErro'
import { buscarCategorias } from '@/lib/dados/categoria'
import { buscarProdutos } from '@/lib/dados/produto'

import { CatalogoProduto } from './_components/CatalogoProduto'
import { SkeletonCatalogoProduto } from './_components/SkeletonCatalogoProduto'

async function ListaProdutosCategoria() {
    // Mantém o catálogo na renderização dinâmica para o filtro ser lido da URL no cliente.
    await connection();

    const dados = await Promise.all([
        buscarCategorias(),
        buscarProdutos(),
    ]).catch((erro) => {
        console.error("Erro ao carregar catálogo de produtos:", erro);
        return null;
    });

    if (dados === null) {
        return (
            <div className="px-2.5 md:px-5 mx-auto w-full max-w-[1360px]">
                <AvisoDeErro mensagem="Não foi possível carregar o catálogo de produtos agora." />
            </div>
        );
    }

    const [categorias, produtos] = dados;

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
