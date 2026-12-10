import { Suspense } from 'react'

import { faPaw } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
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
            <div className="px-2.5 md:px-4 mx-auto mb-6 w-full max-w-[1360px]">
                <AvisoDeErro mensagem="Não foi possível carregar as categorias agora." />
            </div>
        );
    }

    return (
        <section className="mx-auto w-full max-w-[1360px] px-2.5 md:px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
                {banners_categoria
                    .filter((banner) => banner.url_banner)
                    .map((banner) => (
                        <Link
                            key={banner.id}
                            href={`/produto?categoria=${banner.slug}`}
                            className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(59,35,20,0.06)] no-underline [transition:transform_0.2s,box-shadow_0.2s] hover:-translate-y-[5px] hover:shadow-[0_12px_26px_rgba(59,35,20,0.12)]"
                        >
                            <div className="w-full aspect-square overflow-hidden bg-superficie-quente">
                                <Image
                                    src={banner.url_banner!}
                                    alt={banner.nome}
                                    width={400}
                                    height={400}
                                    sizes="(min-width: 768px) 25vw, 50vw"
                                    loading="eager"
                                    className="block w-full h-full object-cover [transition:transform_0.3s] group-hover:scale-[1.03]"
                                />
                            </div>
                            <div className="flex items-center justify-center min-h-[56px] md:min-h-[62px] px-3 py-2.5 bg-white">
                                <span className="font-titulos font-bold text-[14px] sm:text-[15px] md:text-[17px] leading-tight text-center text-texto-item [transition:color_0.2s] group-hover:text-botao-destaque">
                                    {banner.nome}
                                </span>
                            </div>
                        </Link>
                    ))}
            </div>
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

                <section
                    aria-label="Explorar catálogo completo"
                    className="mx-auto w-full max-w-[1360px] px-2.5 md:px-4 mt-8 md:mt-10"
                >
                    <Link
                        href="/produto"
                        className="group relative flex flex-col md:flex-row items-start md:items-center justify-between gap-5 overflow-hidden rounded-2xl bg-cabecalho shadow-[0_4px_20px_rgba(59,35,20,0.06)] px-6 py-7 md:px-10 md:py-9 no-underline [transition:transform_0.2s,box-shadow_0.2s] hover:-translate-y-[3px] hover:shadow-[0_12px_28px_rgba(59,35,20,0.12)]"
                    >
                        <FontAwesomeIcon
                            icon={faPaw}
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-4 -bottom-6 text-[8rem] md:text-[10rem] text-superficie-quente -rotate-12"
                        />
                        <FontAwesomeIcon
                            icon={faPaw}
                            aria-hidden="true"
                            className="pointer-events-none absolute right-28 -top-5 hidden md:block text-[4.5rem] text-superficie-quente rotate-12"
                        />

                        <div className="relative z-10 max-w-[640px]">
                            <span className="inline-block mb-2 px-3 py-1 text-[12px] font-bold tracking-wide uppercase text-botao-destaque bg-superficie-quente rounded-full">
                                Catálogo completo
                            </span>
                            <h2 className="font-titulos text-[1.55rem] sm:text-[1.85rem] md:text-[2.1rem] leading-tight text-texto-item">
                                Tudo para o seu pet, em um só lugar
                            </h2>
                            <p className="mt-1.5 text-[14px] md:text-[15px] leading-relaxed text-texto-suave">
                                Rações, petiscos, brinquedos, camas, higiene, saúde e acessórios
                                selecionados com carinho.
                            </p>
                        </div>

                        <span className="relative z-10 inline-flex items-center justify-center shrink-0 px-6 py-3 text-[15px] font-semibold text-white bg-botao-destaque rounded-full shadow-sm [transition:background-color_0.2s] group-hover:bg-destaque-hover">
                            Explorar produtos
                        </span>
                    </Link>
                </section>

                <h2 className="mt-8 mb-4 md:mt-10 md:mb-6 text-center text-[1.5rem] md:text-[1.75rem] text-texto-item">
                    Produtos por Categoria
                </h2>
                <Suspense fallback={<SkeletonBannersCategoria/>}>
                    <BannerCategoria/>
                </Suspense>
            </main>
            <AssistenteChat />
        </div>
    )
}
