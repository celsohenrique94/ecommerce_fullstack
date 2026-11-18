'use client'

import { useState } from 'react'

import Image from 'next/image'
import Link from 'next/link'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping } from '@fortawesome/free-solid-svg-icons'

import { Botao } from '@/components/Botao'

import { usarCarrinho } from '@/lib/carrinho/carrinho'
import { formatarValor } from '../utils/formatar'

import './produto.css'

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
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
    categoriaInicial: number | null;
}

export function CatalogoProduto({ produtos, categorias, categoriaInicial }: CatalogoProdutoProps) {
    const [categoriaSelecionada, setCategoriaSelecionada] = useState<number | null>(categoriaInicial);

    const produtosExibidos = categoriaSelecionada !== null  // Cria uma nova lista com os produtos da categoria selecionada ou retorna a lista original
        ? produtos.filter((produto) => produto.categoria_id === categoriaSelecionada)
        : produtos;

    function selecionarCategoria(categoria: Categoria | null) { // Se o usuário clicar na mesma categoria mais de uma vez, ela volta a mostrar todos os produtos
        const novaCategoria = 
            categoria === null || categoria.id === categoriaSelecionada
                ? null
                : categoria
        setCategoriaSelecionada(novaCategoria?.id ?? null);
        const url = novaCategoria ? `/produto?categoria=${novaCategoria.slug}` : '/produto'; 
        window.history.replaceState(null, '', url);
    }
    return (
        <div className="blocoConteudo">
            <aside className="menuLateral">
                <h2 className="tituloMenu">Nossa loja</h2>
                <h3 className="secaoMenu"> Categorias</h3>        
                <ul className="listaItensMenu">
                    <li>
                        <Botao
                            className={categoriaSelecionada === null ? 'itemMenuAtivo': 'itemMenu'}
                            label={"Botão categoria"}
                            onClick={() => selecionarCategoria(null)}
                            conteudo={"Todos os produtos"}/>
                    </li>

                    {categorias.map((categoria) => (
                        <li key={categoria.id}>
                            <Botao
                                className={categoriaSelecionada === categoria.id ? 'itemMenuAtivo' : 'itemMenu'}
                                label={`Botão da categoria ${categoria.nome}`}
                                onClick={() => selecionarCategoria(categoria)}
                                conteudo={categoria.nome}/>
                        </li>
                    ))}
                </ul>
            </aside>

            <section className="vitrineProdutos"> 
                {produtosExibidos.map((produto) => (
                    <Link 
                        className="cardProduto" 
                        href={`/produto/${produto.slug}`} 
                        key={produto.id}>
                        <div className="imagemProduto">
                            <Image
                                src={produto.url_imagem}
                                alt={produto.nome}
                                width={230}
                                height={140}
                            />
                            <h2 className="descricaoProduto">{produto.nome}</h2>
                        </div>
    
                        <div className="informacoesCardProduto">
                            <div className="dadosProduto">
                                <p className="precoProduto">{formatarValor(produto.preco_centavos / 100)}</p>
                                <p className="estoqueProduto">Unidades disponíveis: {produto.estoque}</p>
                            </div>
                            <div className="adicionarProdutoCarrinho">
                                <button 
                                    type="button"
                                    onClick={(evento) => {evento.preventDefault(); usarCarrinho.getState().adicionarItem(produto.id)} }>
                                    <FontAwesomeIcon className="iconeCarrinho" icon={faCartShopping}/>Adicionar ao carrinho
                                </button>
                            </div>
                        </div>
                    </Link>
                ))}     
            </section>
        </div>
    );
}