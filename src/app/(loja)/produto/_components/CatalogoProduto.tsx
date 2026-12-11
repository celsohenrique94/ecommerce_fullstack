'use client'

import { useMemo, useState } from 'react'

import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useSearchParams } from 'next/navigation'

import { Botao } from '@/components/Botao'
import { BotaoCarregarMais } from '@/components/BotaoCarregarMais'
import {
    filtrarEOrdenarProdutos,
    type OrdenacaoCatalogo,
} from '@/lib/utils/busca-produtos'
import { temDesconto } from '@/lib/utils/preco'

import { CardProduto } from './CardProduto'

const SLUG_OFERTAS = 'ofertas';
const PRODUTOS_POR_PAGINA = 20;

interface Produto {
    id: number;
    nome: string;
    descricao?: string;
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
    const termoUrl = searchParams.get('busca') ?? '';

    // Vincula busca e paginação a chaves derivadas para sincronizar com a URL e resetar filtros sem setState em useEffect.
    const [estadoBusca, setEstadoBusca] = useState({
        origemUrl: termoUrl,
        valor: termoUrl,
    });
    const termoBusca = estadoBusca.origemUrl === termoUrl ? estadoBusca.valor : termoUrl;
    const [ordenacao, setOrdenacao] = useState<OrdenacaoCatalogo>('padrao');
    const [paginacao, setPaginacao] = useState({
        chave: '',
        quantidade: PRODUTOS_POR_PAGINA,
    });

    const ofertasSelecionada = slugDaCategoria === SLUG_OFERTAS;
    const categoriaSelecionada = ofertasSelecionada
        ? null
        : categorias.find((categoria) => categoria.slug === slugDaCategoria)?.id ?? null;

    const slugAtivoAtual = ofertasSelecionada
        ? SLUG_OFERTAS
        : categorias.find((categoria) => categoria.id === categoriaSelecionada)?.slug ?? null;

    const categoriasPorId = useMemo(
        () => new Map(categorias.map((categoria) => [categoria.id, categoria.nome])),
        [categorias]
    );

    const produtosPorCategoria = useMemo(() => {
        if (ofertasSelecionada) {
            return produtos.filter((produto) => temDesconto(produto.desconto_percentual));
        }
        if (categoriaSelecionada !== null) {
            return produtos.filter((produto) => produto.categoria_id === categoriaSelecionada);
        }
        return produtos;
    }, [produtos, ofertasSelecionada, categoriaSelecionada]);

    const produtosExibidos = useMemo(
        () =>
            filtrarEOrdenarProdutos(produtosPorCategoria, {
                termoBusca,
                ordenacao,
                padraoPorDesconto: ofertasSelecionada,
                categoriasPorId,
            }),
        [produtosPorCategoria, termoBusca, ordenacao, ofertasSelecionada, categoriasPorId]
    );

    // Usa replaceState em vez de router.replace para atualizar a URL no cliente sem disparar nova renderização no servidor.
    function atualizarUrl(slug: string | null, termo: string) {
        const parametros = new URLSearchParams();
        if (slug) parametros.set('categoria', slug);
        const termoLimpo = termo.trim();
        if (termoLimpo) parametros.set('busca', termoLimpo);

        const consulta = parametros.toString();
        const url = consulta ? `/produto?${consulta}` : '/produto';
        window.history.replaceState(null, '', url);
    }

    function definirFiltroUrl(slug: string | null) {
        atualizarUrl(slug, termoBusca);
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

    function alterarBusca(novoTermo: string) {
        setEstadoBusca({ origemUrl: termoUrl, valor: novoTermo });
        atualizarUrl(slugAtivoAtual, novoTermo);
    }

    function limparFiltros() {
        setEstadoBusca({ origemUrl: termoUrl, valor: '' });
        setOrdenacao('padrao');
        atualizarUrl(null, '');
    }

    const possuiBuscaAtiva = termoBusca.trim().length > 0;
    const chavePaginacao = `${slugAtivoAtual ?? ''}|${termoBusca.trim()}|${ordenacao}`;
    const quantidadeVisivel =
        paginacao.chave === chavePaginacao ? paginacao.quantidade : PRODUTOS_POR_PAGINA;
    const produtosVisiveis = produtosExibidos.slice(0, quantidadeVisivel);
    const classesItemMenuAtivo = 'block px-2.5 py-1.5 w-full text-[15px] leading-normal font-[inherit] text-left no-underline text-white bg-botao-destaque rounded-lg border-none cursor-pointer [transition:background_0.2s,color_0.2s]';
    const classesItemMenuInativo = 'block px-2.5 py-1.5 w-full text-[15px] leading-normal font-[inherit] text-left no-underline text-item-menu bg-transparent rounded-lg border-none cursor-pointer [transition:background_0.2s,color_0.2s] hover:text-white hover:bg-item-menu';

    return (
        <div className="flex flex-col min-[900px]:flex-row gap-5 px-5 max-[900px]:px-3 pb-5">
            <aside className="shrink-0 self-start p-2.5 w-full min-[900px]:w-[250px] bg-cabecalho [border:var(--bordaPadrao)] rounded-lg shadow-menu">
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

            <div className="flex flex-col grow min-w-0 gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 bg-cabecalho [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                    <div className="relative flex-1 min-w-0">
                        <FontAwesomeIcon
                            icon={faMagnifyingGlass}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.9rem] text-texto-suave"
                        />
                        <input
                            type="search"
                            aria-label="Buscar produtos"
                            value={termoBusca}
                            onChange={(evento) => alterarBusca(evento.target.value)}
                            placeholder="Buscar produtos (ex.: ração, aquário, coleira)..."
                            className="w-full min-h-10 pl-9 pr-9 py-2 rounded-lg border border-borda bg-white text-[14px] font-[inherit] text-texto-item placeholder:text-texto-suave/80 focus:outline-none focus:border-botao-destaque focus:shadow-foco [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                        />
                        {possuiBuscaAtiva && (
                            <button
                                type="button"
                                aria-label="Limpar busca"
                                onClick={() => alterarBusca('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full border-0 bg-transparent text-texto-suave cursor-pointer hover:bg-superficie-quente hover:text-texto-item"
                            >
                                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <span className="text-[0.82rem] text-texto-suave whitespace-nowrap">
                            {produtosExibidos.length}{' '}
                            {produtosExibidos.length === 1 ? 'produto' : 'produtos'}
                        </span>
                        <select
                            aria-label="Ordenar produtos"
                            value={ordenacao}
                            onChange={(evento) =>
                                setOrdenacao(evento.target.value as OrdenacaoCatalogo)
                            }
                            className="min-h-10 rounded-lg border border-borda bg-white px-3 py-2 text-[14px] font-[inherit] text-texto-item cursor-pointer focus:outline-none focus:border-botao-destaque focus:shadow-foco"
                        >
                            <option value="padrao">
                                {possuiBuscaAtiva
                                    ? 'Mais relevantes'
                                    : ofertasSelecionada
                                      ? 'Maior desconto'
                                      : 'Padrão (A–Z)'}
                            </option>
                            <option value="menor-preco">Menor preço</option>
                            <option value="maior-preco">Maior preço</option>
                            <option value="maior-desconto">Maior desconto</option>
                        </select>
                    </div>
                </div>

                {ofertasSelecionada && !possuiBuscaAtiva && produtosExibidos.length === 0 ? (
                    <section className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                        <p className="text-[1.1rem] font-semibold text-texto-item">
                            Nenhum produto em promoção no momento
                        </p>
                        <p className="text-[0.9rem] text-texto-suave">
                            Volte em breve ou confira todos os nossos produtos disponíveis na loja.
                        </p>
                    </section>
                ) : produtosExibidos.length === 0 ? (
                    <section className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                        <p className="text-[1.1rem] font-semibold text-texto-item">
                            Nenhum produto encontrado
                        </p>
                        <p className="text-[0.9rem] text-texto-suave">
                            {possuiBuscaAtiva
                                ? `Não encontramos resultados para "${termoBusca.trim()}". Tente outro termo ou limpe os filtros.`
                                : 'Não há produtos disponíveis nesta categoria no momento.'}
                        </p>
                        <button
                            type="button"
                            onClick={limparFiltros}
                            className="px-4 py-2 text-[0.85rem] font-semibold font-[inherit] text-white bg-botao-destaque border-0 rounded-lg cursor-pointer hover:bg-destaque-hover"
                        >
                            Limpar filtros
                        </button>
                    </section>
                ) : (
                    <>
                        <section className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[600px]:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] auto-rows-auto min-[900px]:auto-rows-[340px] grow gap-2.5 p-2.5 min-[600px]:gap-5 min-[600px]:p-5 min-w-0">
                            {produtosVisiveis.map((produto) => (
                                <CardProduto
                                    key={produto.id}
                                    produto={produto}/>
                            ))}
                        </section>
                        <BotaoCarregarMais
                            exibidos={produtosVisiveis.length}
                            total={produtosExibidos.length}
                            rotuloSingular="produto"
                            rotuloPlural="produtos"
                            aoCarregarMais={() =>
                                setPaginacao({
                                    chave: chavePaginacao,
                                    quantidade: quantidadeVisivel + PRODUTOS_POR_PAGINA,
                                })
                            }
                        />
                    </>
                )}
            </div>
        </div>
    );
}