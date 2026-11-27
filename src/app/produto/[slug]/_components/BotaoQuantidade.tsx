'use client'

import { useEffect, useRef, useState } from 'react'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faCheck, faMinus, faPlus } from '@fortawesome/free-solid-svg-icons'

import { usarCarrinho } from '@/lib/carrinho/carrinho'
import { Botao } from '@/components/Botao'
import { BotaoCheckout } from '@/components/BotaoCheckout' // ajuste para onde o arquivo está

interface BotaoQuantidadeProps {
    id: number;
    estoque: number
}

export function BotaoQuantidade({id, estoque} : BotaoQuantidadeProps) {
    const [quantidade, setQuantidade] = useState(1);
    const [avisoCarrinho, setAvisoCarrinho] = useState<string | null>(null);
    const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (temporizador.current) clearTimeout(temporizador.current);
        };
    }, []);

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

    const mostrarAviso = (texto: string) => {
        setAvisoCarrinho(texto);
        if (temporizador.current) clearTimeout(temporizador.current);
        temporizador.current = setTimeout(() => setAvisoCarrinho(null), 2500);
    }

    const adicionarAoCarrinho = () => {
        const jaNoCarrinho = usarCarrinho.getState().itens.some((item) => item.id === id);

        if (jaNoCarrinho) {
            mostrarAviso("Já está no carrinho");
            return;
        }

        usarCarrinho.getState().adicionarItem(id, quantidade);
        mostrarAviso("Adicionado ao carrinho!");
    }

    return (
        <div className="produtoEspecificoPainelInteracao">
            <div className="produtoEspecificoInformacoesQuantidade">
                <div className="produtoEspecificoQuantidade">
                    <Botao
                        className={"produtoEspecificoBotaoQuantidade"}
                        label={"Diminuir quantidade"}
                        onClick={diminuir}
                        conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                    <span className="produtoEspecificoValorQuantidade">{quantidade}</span>
                    <Botao
                        className={"produtoEspecificoBotaoQuantidade"}
                        label={"Aumentar quantidade"}
                        onClick={aumentar}
                        conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
                </div>
                <span className="produtoEspecificoEstoqueDisponivel">Restam {estoque} unidades</span>
            </div>
            <div className="produtoEspecificoBotoes">
                <Botao
                    className={"produtoEspecificoBotaoAdicionarCarrinho"}
                    onClick={adicionarAoCarrinho}
                    conteudo={
                        avisoCarrinho
                            ? <><FontAwesomeIcon icon={faCheck}/> {avisoCarrinho}</>
                            : <><FontAwesomeIcon icon={faCartShopping}/> Adicionar ao carrinho</>
                    }/>
                <BotaoCheckout
                    className="produtoEspecificoBotaoCheckout"
                    itens={[{ id, quantidade }]}
                    textoPadrao="Comprar agora"
                />
            </div>
        </div>
    );
}