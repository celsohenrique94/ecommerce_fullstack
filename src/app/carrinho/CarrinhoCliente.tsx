'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMinus, faTrash, faPlus, faLock } from '@fortawesome/free-solid-svg-icons'

import { Botao } from '@/components/Botao'
import { buscarProdutosPorId } from '@/lib/acoes/produtos'

import { formatarValor } from '../utils/formatar'
import { usarCarrinho } from '@/lib/carrinho/carrinho'
import { SkeletonCarrinho } from './SkeletonCarrinho'

import './carrinho.css'

export function CarrinhoCliente() {
    const itens = usarCarrinho((estado) => estado.itens);
    
    const [produtos, setProdutos] = useState<Awaited<ReturnType<typeof buscarProdutosPorId>> | null>(null);

    const idsChave = itens.map((item) => item.id).join(',');

    useEffect(() => {
        async function carregar() {
            if (idsChave === '') {
                setProdutos([]);
                return;
            }
            const ids = idsChave.split(',').map(Number);
            const dados = await buscarProdutosPorId(ids);
            setProdutos(dados);
        }
        carregar();
    }, [idsChave]);

    if (produtos === null) { return <SkeletonCarrinho/> };
    
    const lista = itens.flatMap((item) => {
        const produto = produtos.find((p) => p.id === item.id);
        if (!produto) return [];
        return [{ ...produto, quantidadeSelecionada: item.quantidade }];
    });

    const totalItens = lista.reduce((soma, item) => soma + item.quantidadeSelecionada, 0);
    const totalValor = lista.reduce((soma, item) => soma + item.preco_centavos * item.quantidadeSelecionada, 0);

    return (
        <div className="checkoutGrid">
            <section>
                <div className="painelCartaoCarrinho">
                    <h2 className="secaoTituloCarrinho barraLateral">
                        <span>{produtos.length === 0 ? 'Seu carrinho está vazio' : 'Meu carrinho'}</span>
                        <span className="textoPedidoCarrinho">{produtos.length} itens</span>
                    </h2>
                    <div className="listaCarrinho">
                        {lista.map((item) => (
                            <div className="carrinhoDeItem itemCarrinho" key={item.id}>
                                <div className="informacaoItem">
                                    <div className="tituloItem">{item.nome}</div>
                                    <div className="precoUnitario">{formatarValor(item.preco_centavos / 100)}/un</div>
                                </div>

                                <div className="controleQuantidade">
                                    <Botao 
                                        className={"botaoQuantidade"}
                                        label={`Diminuir quantidade de ${item.nome}`}
                                        onClick={() => usarCarrinho.getState().diminuir(item.id)}
                                        conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                                    <span className="valorQuantidade">{item.quantidadeSelecionada}</span>
                                    <Botao
                                        className={"botaoQuantidade"}
                                        label={`Aumentar quantidade de ${item.nome}`}
                                        onClick={ () => {if (item.quantidadeSelecionada < item.estoque) { usarCarrinho.getState().aumentar(item.id) }}}
                                        conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
                                </div>

                                <div className="precoItem">{formatarValor((item.preco_centavos * item.quantidadeSelecionada) / 100)}</div>
                                <Botao
                                    className={"botaoRemover"}
                                    label={`Remover ${item.nome} do carrinho`}
                                    onClick={() => usarCarrinho.getState().removerItemCarrinho(item.id)}
                                    conteudo={<FontAwesomeIcon icon={faTrash}/>}/>
                            </div>
                          ))}
                    </div>
                    <Link href="/" className="linkContinuar">
                        ← Continuar comprando
                    </Link>
                </div>
            </section>

            <aside className="barraLateralCheckout">
                <div className="painelCartaoCarrinho">
                    <h2 className="secaoTituloCarrinho">Resumo</h2>

                    <div className="linhasSumario">
                        <div className="linhaSumario">
                            <span>Subtotal ({totalItens})</span>
                            <span>{formatarValor(totalValor / 100)}</span>
                        </div>
                        <div className="totalLinhasSumario">
                            <span>Total</span>
                            <span className="precoTotal">{formatarValor(totalValor / 100)}</span>
                        </div>
                    </div>

                    <Link href="/checkout" className="botaoEnviar botaoLink">
                        <FontAwesomeIcon icon={faLock} /> Ir para o checkout
                    </Link>
                </div>
            </aside>
        </div>
    );
}