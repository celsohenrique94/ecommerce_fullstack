'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faCheck, faLock, faMinus, faPlus } from '@fortawesome/free-solid-svg-icons'

import { Botao } from '@/components/Botao'
import { usarCarrinho } from '@/lib/carrinho/carrinho'

interface BotaoQuantidadeProps {
    id: number;
    estoque: number
}

export function BotaoQuantidade({id, estoque} : BotaoQuantidadeProps) {
    const router = useRouter();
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

    const comprarAgora = () => {
        const estadoCarrinho = usarCarrinho.getState();
        const jaNoCarrinho = estadoCarrinho.itens.some((item) => item.id === id);

        if (jaNoCarrinho) {
            estadoCarrinho.definirQuantidade(id, quantidade);
        } else {
            estadoCarrinho.adicionarItem(id, quantidade);
        }

        router.push("/carrinho");
    }

    return (
        <div className="flex flex-col gap-[30px]">
            <div className="flex items-center gap-4">
                <div className="mt-[5px]">
                    <Botao
                        className="rounded-[4px] p-[5px] border-0 bg-navegacao text-item-menu cursor-pointer [transition:background-color_0.15s] hover:bg-mel"
                        label="Diminuir quantidade"
                        onClick={diminuir}
                        conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                    <span className="p-2.5">{quantidade}</span>
                    <Botao
                        className="rounded-[4px] p-[5px] border-0 bg-navegacao text-item-menu cursor-pointer [transition:background-color_0.15s] hover:bg-mel"
                        label="Aumentar quantidade"
                        onClick={aumentar}
                        conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
                </div>
                <span className="inline-block px-2 py-0.5 text-[0.8rem] text-item-menu bg-mel rounded-full">Restam {estoque} unidades</span>
            </div>
            <div className="flex flex-col gap-2.5">
                <Botao
                    className={"flex justify-center items-center gap-2 cursor-pointer border-none rounded-[10px] bg-checkout p-[15px] w-full text-white font-bold text-[1rem] font-[inherit] shadow-[0_4px_12px_rgba(194,65,12,0.25)] [transition:background-color_0.2s] hover:bg-destaque-hover"}
                    onClick={adicionarAoCarrinho}
                    conteudo={
                        avisoCarrinho
                            ? <><FontAwesomeIcon icon={faCheck}/> {avisoCarrinho}</>
                            : <><FontAwesomeIcon icon={faCartShopping}/> Adicionar ao carrinho</>
                    }/>
                <Botao
                    className="flex justify-center items-center gap-2 cursor-pointer border-2 border-botao-destaque rounded-[10px] bg-white p-[13px] text-botao-destaque font-bold text-[1rem] font-[inherit] [transition:background-color_0.2s,color_0.2s] hover:bg-botao-destaque hover:text-white"
                    onClick={comprarAgora}
                    conteudo={<><FontAwesomeIcon icon={faLock}/> Comprar agora</>}
                />
            </div>
        </div>
    );
}