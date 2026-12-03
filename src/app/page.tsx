import { Suspense } from 'react'

import Image from 'next/image'
import Link from 'next/link'

import { AssistenteChat } from '@/components/AssistenteChat'
import { buscarCategorias } from '@/lib/dados/categoria'

import { SkeletonBannersCategoria } from './pagina-inicial/_components/SkeletonBannersCategoria'

import './pagina-inicial/pagina-inicial.css'

async function BannerCategoria() {
    const banners_categoria = await buscarCategorias();

    return (
        <section className="blocoBannersCategoria">
                    {banners_categoria
                        .filter((banner) => banner.url_banner)
                        .map((banner) => (
                            <div className="bannerCategoria" key={banner.id}>
                                <Link href={`/produto?categoria=${banner.slug}`}>
                                    <Image
                                        src={banner.url_banner!}
                                        alt={banner.nome}
                                        width={0}
                                        height={0}
                                        sizes="100vw"
                                        loading="eager"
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
            <main className="paginaInicial">
                <section className="bannerProdutosLink">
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
                <h2 className="tituloDestaque">Produtos por Categoria</h2>
                <Suspense fallback={<SkeletonBannersCategoria/>}>
                    <BannerCategoria/>
                </Suspense>
            </main>
            <AssistenteChat />
        </div>
    )
}