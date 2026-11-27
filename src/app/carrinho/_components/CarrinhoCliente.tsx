'use client'

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { buscarProdutosPorId } from '@/lib/acoes/produtos';
import { usarCarrinho } from '@/lib/carrinho/carrinho';

import { ItemCarrinho } from './ItemCarrinho';
import { ResumoCarrinho } from './ResumoCarrinho';
import { SkeletonCarrinho } from './SkeletonCarrinho';

type ProdutosDoCarrinho = Awaited<ReturnType<typeof buscarProdutosPorId>>;

export function CarrinhoCliente() {
    const itensDoCarrinho = usarCarrinho((estadoCarrinho) => estadoCarrinho.itens);

    const [produtosCarregados, setProdutosCarregados] = useState<ProdutosDoCarrinho | null>(null);

    const idsProdutosSeparadosPorVirgula = itensDoCarrinho.map((itemCarrinho) => itemCarrinho.id).join(',');

    useEffect(() => {
        async function carregarProdutosDoCarrinho() {
            if (idsProdutosSeparadosPorVirgula === '') {
                setProdutosCarregados([]);
                return;
            }
            const idsProdutos = idsProdutosSeparadosPorVirgula.split(',').map(Number);
            const produtosEncontrados = await buscarProdutosPorId(idsProdutos);
            setProdutosCarregados(produtosEncontrados);
        }
        carregarProdutosDoCarrinho();
    }, [idsProdutosSeparadosPorVirgula]);

    if (produtosCarregados === null) { return <SkeletonCarrinho/> };

    const itensComDadosDoProduto = itensDoCarrinho.flatMap((itemCarrinho) => {
        const produtoEncontrado = produtosCarregados.find((produto) => produto.id === itemCarrinho.id);
        if (!produtoEncontrado) return [];
        return [{ ...produtoEncontrado, quantidadeSelecionada: itemCarrinho.quantidade }];
    });

    const quantidadeTotalItens = itensComDadosDoProduto.reduce(
        (somaQuantidades, itemDetalhado) => somaQuantidades + itemDetalhado.quantidadeSelecionada,
        0
    );
    const valorTotalCentavos = itensComDadosDoProduto.reduce(
        (somaValores, itemDetalhado) => somaValores + itemDetalhado.preco_centavos * itemDetalhado.quantidadeSelecionada,
        0
    );

    return (
        <div className="carrinhoGrade">
            <section>
                <div className="carrinhoPainel">
                    <h2 className="carrinhoPainelTitulo">
                        <span>{produtosCarregados.length === 0 ? 'Seu carrinho está vazio' : 'Meu carrinho'}</span>
                        <span className="carrinhoPainelQuantidade">{produtosCarregados.length} itens</span>
                    </h2>
                    <div className="carrinhoLista">
                        {itensComDadosDoProduto.map((itemDetalhado) => (
                            <ItemCarrinho
                                key={itemDetalhado.id}
                                item={itemDetalhado}
                                botaoAumentar={() => {
                                    if (itemDetalhado.quantidadeSelecionada < itemDetalhado.estoque) {
                                        usarCarrinho.getState().aumentarQuantidade(itemDetalhado.id);
                                    }
                                }}
                                botaoDiminuir={() => usarCarrinho.getState().diminuirQuantidade(itemDetalhado.id)}
                                botaoRemover={() => usarCarrinho.getState().removerItemCarrinho(itemDetalhado.id)}
                            />
                        ))}
                    </div>
                    <Link href="/" className="carrinhoLinkContinuar">
                        ← Continuar comprando
                    </Link>
                </div>
            </section>
            <ResumoCarrinho totalItens={quantidadeTotalItens} totalValor={valorTotalCentavos}/>
        </div>
    );
}