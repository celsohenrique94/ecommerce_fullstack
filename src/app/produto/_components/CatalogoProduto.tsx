'use client'

import { useSearchParams } from 'next/navigation'

import { Botao } from '@/components/Botao'
import { temDesconto } from '@/lib/utils/preco'

import { CardProduto } from './CardProduto'

const SLUG_OFERTAS = 'ofertas';

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    categoria_id: number;
    slug: string;
    estoque: number;
}

interface Categoria {
    id: number;
    nome: string;
    slug: string;
}

interface CatalogoProdutoProps {
    produtos: Produto[];
    categorias: Categoria[];
}

export function CatalogoProduto({ produtos, categorias }: CatalogoProdutoProps) {
    const searchParams = useSearchParams();
    const slugDaCategoria = searchParams.get('categoria');
    const ofertasSelecionada = slugDaCategoria === SLUG_OFERTAS;
    const categoriaSelecionada = ofertasSelecionada
        ? null
        : categorias.find((categoria) => categoria.slug === slugDaCategoria)?.id ?? null;

    const produtosExibidos = ofertasSelecionada
        ? produtos
              .filter((produto) => temDesconto(produto.desconto_percentual))
              .sort(
                  (produtoA, produtoB) =>
                      produtoB.desconto_percentual - produtoA.desconto_percentual
              )
        : categoriaSelecionada !== null
          ? produtos.filter((produto) => produto.categoria_id === categoriaSelecionada)
          : produtos;

    function definirFiltroUrl(slug: string | null) {
        const url = slug ? `/produto?categoria=${slug}` : '/produto';
        window.history.replaceState(null, '', url);
    }

    function definirCategoria(id: number | null) {
        const categoria = id === null
            ? null
            : categorias.find((categoria) => categoria.id === id) ?? null;
        definirFiltroUrl(categoria?.slug ?? null);
    }

    // Clicar na categoria já ativa volta para "todos".
    function selecionarCategoria(categoria: Categoria | null) {
        const novaCategoria =
            categoria === null || categoria.id === categoriaSelecionada
                ? null
                : categoria;
        definirCategoria(novaCategoria?.id ?? null);
    }

    function selecionarOfertas() {
        definirFiltroUrl(ofertasSelecionada ? null : SLUG_OFERTAS);
    }
    const classesItemMenuAtivo = 'block px-2.5 py-1.5 w-full text-[15px] leading-normal font-[inherit] text-left no-underline text-white bg-botao-destaque rounded-lg border-none cursor-pointer [transition:background_0.2s,color_0.2s]';
    const classesItemMenuInativo = 'block px-2.5 py-1.5 w-full text-[15px] leading-normal font-[inherit] text-left no-underline text-item-menu bg-transparent rounded-lg border-none cursor-pointer [transition:background_0.2s,color_0.2s] hover:text-white hover:bg-item-menu';

    return (
        <div className="flex flex-col min-[900px]:flex-row gap-5 px-5 max-[900px]:px-3 pb-5">
            <aside className="shrink-0 p-2.5 w-full min-[900px]:w-[250px] bg-cabecalho [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                <h2 className="mb-5 max-[900px]:mb-3 pb-[5px] text-center text-item-menu [border-bottom:var(--bordaMenu)]">Nossa loja</h2>
                <h3 className="mb-[15px] max-[900px]:mb-2 px-2.5 py-1.5 text-[1.1em] font-bold text-item-menu"> Categorias</h3>
                <select
                    aria-label="Filtrar por categoria"
                    className="min-[900px]:hidden mb-4 w-full max-w-sm min-h-11 rounded-lg border border-borda bg-white px-3 py-2 text-[15px] leading-normal font-[inherit] text-item-menu cursor-pointer focus:outline-none focus:border-botao-destaque focus:shadow-foco"
                    value={
                        ofertasSelecionada
                            ? SLUG_OFERTAS
                            : categoriaSelecionada === null
                              ? ""
                              : String(categoriaSelecionada)
                    }
                    onChange={(evento) => {
                        const valor = evento.target.value;
                        if (valor === SLUG_OFERTAS) {
                            definirFiltroUrl(SLUG_OFERTAS);
                            return;
                        }
                        definirCategoria(valor === "" ? null : Number(valor));
                    }}
                >
                    <option value="">Todas as categorias</option>
                    <option value={SLUG_OFERTAS}>Ofertas</option>
                    {categorias.map((categoria) => (
                        <option key={categoria.id} value={categoria.id}>
                            {categoria.nome}
                        </option>
                    ))}
                </select>

                <ul className="mb-5 leading-[2.2] list-none [border-bottom:var(--bordaMenu)] max-[900px]:hidden">
                    <li className="mb-1">
                        <Botao
                            className={!ofertasSelecionada && categoriaSelecionada === null ? classesItemMenuAtivo : classesItemMenuInativo}
                            label={"Botão categoria"}
                            onClick={() => selecionarCategoria(null)}
                            conteudo={"Todos os produtos"}/>
                    </li>

                    <li className="mb-1">
                        <Botao
                            className={ofertasSelecionada ? classesItemMenuAtivo : classesItemMenuInativo}
                            label={"Botão da categoria Ofertas"}
                            onClick={selecionarOfertas}
                            conteudo={"Ofertas"}/>
                    </li>

                    {categorias.map((categoria) => (
                        <li key={categoria.id} className="mb-1">
                            <Botao
                                className={categoriaSelecionada === categoria.id ? classesItemMenuAtivo : classesItemMenuInativo}
                                label={`Botão da categoria ${categoria.nome}`}
                                onClick={() => selecionarCategoria(categoria)}
                                conteudo={categoria.nome}/>
                        </li>
                    ))}
                </ul>
            </aside>

            {ofertasSelecionada && produtosExibidos.length === 0 ? (
                <section className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                    <p className="text-[1.1rem] font-semibold text-texto-item">
                        Nenhum produto em promoção no momento
                    </p>
                    <p className="text-[0.9rem] text-texto-suave">
                        Volte em breve ou confira todos os nossos produtos disponíveis na loja.
                    </p>
                </section>
            ) : (
                <section className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[600px]:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] auto-rows-auto min-[900px]:auto-rows-[340px] grow gap-2.5 p-2.5 min-[600px]:gap-5 min-[600px]:p-5 min-w-0">
                    {produtosExibidos.map((produto) => (
                        <CardProduto 
                            key={produto.id}    
                            produto={produto}/>
                    ))}     
                </section>
            )}
        </div>
    );
}