import { Suspense } from 'react'

import Image from 'next/image'
import Link from 'next/link'

import { AssistenteChat } from '@/components/AssistenteChat'
import { AvisoDeErro } from '@/components/AvisoDeErro'
import { buscarCategorias } from '@/lib/dados/categoria'

import { BannersPromocionais } from './pagina-inicial/_components/BannersPromocionais'
import { BarraBuscaInicial } from './pagina-inicial/_components/BarraBuscaInicial'
import { ProdutosDestaque } from './pagina-inicial/_components/ProdutosDestaque'
import { SkeletonBannersCategoria } from './pagina-inicial/_components/SkeletonBannersCategoria'
import { SkeletonBannersPromocionais } from './pagina-inicial/_components/SkeletonBannersPromocionais'
import { SkeletonBarraBuscaInicial } from './pagina-inicial/_components/SkeletonBarraBuscaInicial'
import { SkeletonProdutosDestaque } from './pagina-inicial/_components/SkeletonProdutosDestaque'

async function BannerCategoria() {
    const banners_categoria = await buscarCategorias().catch((erro) => {
        console.error("Erro ao carregar categorias na página inicial:", erro);
        return null;
    });

    if (banners_categoria === null) {
        return (
            <div className="px-2.5 md:px-5 mx-auto mb-6 w-full max-w-[1360px]">
                <AvisoDeErro mensagem="Não foi possível carregar as categorias agora." />
            </div>
        );
    }

    return (
        <section className="grid grid-cols-2 md:grid-cols-4 w-full h-auto">
                    {banners_categoria
                        .filter((banner) => banner.url_banner)
                        .map((banner) => (
                            <div className="px-2.5 pt-2.5 pb-0 hover:-translate-y-[6px]" key={banner.id}>
                                <Link href={`/produto?categoria=${banner.slug}`}>
                                    <Image
                                        src={banner.url_banner!}
                                        alt={banner.nome}
                                        width={0}
                                        height={0}
                                        sizes="100vw"
                                        loading="eager"
                                        className="w-full h-auto object-cover"
                                        />
                                </Link>
                            </div>
                        ))}
                </section>
    );
}

export default function PaginaInicial() {
    return (
        <div>
            <main>
                <Suspense fallback={<SkeletonBarraBuscaInicial/>}>
                    <BarraBuscaInicial/>
                </Suspense>
                <Suspense fallback={<SkeletonBannersPromocionais/>}>
                    <BannersPromocionais/>
                </Suspense>
                <Suspense fallback={<SkeletonProdutosDestaque/>}>
                    <ProdutosDestaque/>
                </Suspense>
                <section className="px-2.5 mt-6 md:mt-10">
                    <Link href="/produto"> 
                        <Image
                            src="/banners/banner-explorar-produto.png"
                            alt="Banner Produtos"
                            width={0}                  
                            height={0}
                            sizes="100vw"              
                            loading="eager"
                            style={{ 
                                width: '100%',        
                                height: 'auto',       
                                objectFit: 'cover',
                                
                            }}  
                        />
                    </Link>
                </section>
                <h2 className="m-5 md:m-[30px] text-center">Produtos por Categoria</h2>
                <Suspense fallback={<SkeletonBannersCategoria/>}>
                    <BannerCategoria/>
                </Suspense>
            </main>
            <AssistenteChat />
        </div>
    )
}