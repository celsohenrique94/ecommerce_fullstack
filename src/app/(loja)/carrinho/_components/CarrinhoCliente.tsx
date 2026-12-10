'use client'

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { AvisoDeErro } from '@/components/AvisoDeErro';
import { PainelCartao } from '@/components/PainelCartao';
import { TituloSecao } from '@/components/TituloSecao';
import { buscarProdutosPorId } from '@/lib/acoes/produtos';
import { usarCarrinho } from '@/lib/carrinho/carrinho';
import { calcularPrecoComDesconto } from '@/lib/utils/preco';

import { ItemCarrinho } from './ItemCarrinho';
import { ResumoCarrinho } from './ResumoCarrinho';
import { SkeletonCarrinho } from './SkeletonCarrinho';

type ProdutosDoCarrinho = Awaited<ReturnType<typeof buscarProdutosPorId>>;

export function CarrinhoCliente() {
    const itensDoCarrinho = usarCarrinho((estadoCarrinho) => estadoCarrinho.itens);

    const [produtosCarregados, setProdutosCarregados] = useState<ProdutosDoCarrinho | null>(null);
    const [erroAoCarregarProdutos, setErroAoCarregarProdutos] = useState(false);
    const [tentativaDeCarregamento, setTentativaDeCarregamento] = useState(0);

    // Depende só da lista de IDs para não refazer a consulta ao banco quando apenas quantidades mudam.
    const idsProdutosSeparadosPorVirgula = itensDoCarrinho.map((itemCarrinho) => itemCarrinho.id).join(',');

    useEffect(() => {
        let componenteMontado = true;

        async function carregarProdutosDoCarrinho() {
            setErroAoCarregarProdutos(false);

            if (idsProdutosSeparadosPorVirgula === '') {
                setProdutosCarregados([]);
                return;
            }

            const idsProdutos = idsProdutosSeparadosPorVirgula.split(',').map(Number);

            try {
                const produtosEncontrados = await buscarProdutosPorId(idsProdutos);

                if (componenteMontado) {
                    // Limpa do localStorage produtos que foram desativados ou removidos desde a última visita.
                    const idsAtivosEncontrados = new Set(
                        produtosEncontrados.map((produto) => produto.id)
                    );

                    for (const idConsultado of idsProdutos) {
                        if (!idsAtivosEncontrados.has(idConsultado)) {
                            usarCarrinho.getState().removerItemCarrinho(idConsultado);
                        }
                    }

                    setProdutosCarregados(produtosEncontrados);
                }
            } catch {
                if (componenteMontado) {
                    setErroAoCarregarProdutos(true);
                }
            }
        }

        carregarProdutosDoCarrinho();

        return () => {
            componenteMontado = false;
        };
    }, [idsProdutosSeparadosPorVirgula, tentativaDeCarregamento]);

    if (erroAoCarregarProdutos) {
        return (
            <AvisoDeErro
                mensagem="Não foi possível carregar os produtos do carrinho."
                aoTentarNovamente={() => setTentativaDeCarregamento((tentativa) => tentativa + 1)}
            />
        );
    }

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
        (somaValores, itemDetalhado) => {
            const precoUnitarioCentavos = calcularPrecoComDesconto(
                itemDetalhado.preco_centavos,
                itemDetalhado.desconto_percentual
            );
            return somaValores + precoUnitarioCentavos * itemDetalhado.quantidadeSelecionada;
        },
        0
    );

    return (
        <div className="grid grid-cols-1 gap-[30px] min-[1000px]:grid-cols-[1fr_400px]">
            <section>
                <PainelCartao>
                    <TituloSecao className="justify-between">
                        <span>{itensComDadosDoProduto.length === 0 ? 'Seu carrinho está vazio' : 'Meu carrinho'}</span>
                        <span className="text-[0.8rem] font-normal text-texto-suave">
                            {itensComDadosDoProduto.length}{" "}
                            {itensComDadosDoProduto.length === 1 ? "item" : "itens"}
                        </span>
                    </TituloSecao>
                    <div className="flex flex-col">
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
                    <Link href="/" className="inline-block mt-4 text-[0.85rem] font-semibold text-item-menu no-underline hover:underline">
                        ← Continuar comprando
                    </Link>
                </PainelCartao>
            </section>
            <ResumoCarrinho totalItens={quantidadeTotalItens} totalValor={valorTotalCentavos}/>
        </div>
    );
}
