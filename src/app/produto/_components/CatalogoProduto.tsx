'use client'

import { useState } from 'react'

import { Botao } from '@/components/Botao'
import { usarCarrinho } from '@/lib/carrinho/carrinho'

import { CardProduto } from './CardProduto'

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
        <div className="blocoConteudoPaginaProduto">
            <aside className="menuLateralPaginaProduto">
                <h2 className="tituloMenuLateralPaginaProduto">Nossa loja</h2>
                <h3 className="secaoMenuLateralPaginaProduto"> Categorias</h3>        
                <ul className="listaItensMenuLateralPaginaProduto">
                    <li>
                        <Botao
                            className={categoriaSelecionada === null ? 'itemMenuLateralPaginaProdutoAtivo': 'itemMenuLateralPaginaProduto'}
                            label={"Botão categoria"}
                            onClick={() => selecionarCategoria(null)}
                            conteudo={"Todos os produtos"}/>
                    </li>

                    {categorias.map((categoria) => (
                        <li key={categoria.id}>
                            <Botao
                                className={categoriaSelecionada === categoria.id ? 'itemMenuLateralPaginaProdutoAtivo' : 'itemMenuLateralPaginaProduto'}
                                label={`Botão da categoria ${categoria.nome}`}
                                onClick={() => selecionarCategoria(categoria)}
                                conteudo={categoria.nome}/>
                        </li>
                    ))}
                </ul>
            </aside>

            <section className="vitrineProdutos"> 
                {produtosExibidos.map((produto) => (
                    <CardProduto 
                        key={produto.id}    
                        produto={produto}/>
                ))}     
            </section>
        </div>
    );
}