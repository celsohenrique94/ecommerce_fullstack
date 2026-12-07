import { Suspense } from 'react'

import Image from 'next/image'
import Link from 'next/link'

import { AssistenteChat } from '@/components/AssistenteChat'
import { buscarCategorias } from '@/lib/dados/categoria'

import { ProdutosDestaque } from './pagina-inicial/_components/ProdutosDestaque'
import { SkeletonBannersCategoria } from './pagina-inicial/_components/SkeletonBannersCategoria'
import { SkeletonProdutosDestaque } from './pagina-inicial/_components/SkeletonProdutosDestaque'

async function BannerCategoria() {
    const banners_categoria = await buscarCategorias();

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
                <section className="p-2.5">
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
                <Suspense fallback={<SkeletonProdutosDestaque/>}>
                    <ProdutosDestaque/>
                </Suspense>
                <h2 className="m-5 md:m-[30px] text-center">Produtos por Categoria</h2>
                <Suspense fallback={<SkeletonBannersCategoria/>}>
                    <BannerCategoria/>
                </Suspense>
            </main>
            <AssistenteChat />
        </div>
    )
}