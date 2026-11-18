'use client'

import { useState } from 'react'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faMinus, faPlus } from '@fortawesome/free-solid-svg-icons'

import { usarCarrinho } from '@/lib/carrinho/carrinho'
import { Botao } from '@/components/Botao'

import './produto-id.css'

interface BotaoQuantidadeProps {
    id: number;
    estoque: number
}

export function BotaoQuantidade({id, estoque} : BotaoQuantidadeProps) {
    const [quantidade, setQuantidade] = useState(1);

    const aumentar = () => {
        if (quantidade < estoque) {
            setQuantidade(quantidade + 1);
        }
    }

    const diminuir = () => {
        if (quantidade > 1) {
            setQuantidade(quantidade - 1);
        }
    }

    return (
        <div className="painelInteracaoProduto">
            <div className="produtoCompra">
                <div className="controleQuantidade">
                    <Botao
                        className={"botaoQuantidade"}
                        label={"Diminuir quantidade"}
                        onClick={diminuir}
                        conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                    <span className="valorQuantidade">{quantidade}</span>
                    <Botao
                        className={"botaoQuantidade"}
                        label={"Aumentar quantidade"}
                        onClick={aumentar}
                        conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
                </div>
                <span className="avisoEstoque">Restam {estoque} unidades</span>
            </div>
            <div className="produtoBotoes">
                <Botao
                    className={"botaoAdicionarCarrinho"}
                    onClick={() => usarCarrinho.getState().adicionarItem(id, quantidade)}
                    conteudo={<><FontAwesomeIcon icon={faCartShopping}/> Adicionar ao carrinho</>}/>
                <button className="botaoContorno" type="button">Comprar agora</button>
            </div>
        </div>
    );
}