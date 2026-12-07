"use client";

import { useEffect, useRef, useState } from "react";

import { faCartShopping, faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { usarCarrinho } from "@/lib/carrinho/carrinho";

interface BotaoAdicionarCarrinhoProps {
    id: number;
    disponivel: boolean;
    className?: string;
}

const DURACAO_FEEDBACK_MS = 2_000;

export function BotaoAdicionarCarrinho({
    id,
    disponivel,
    className = "",
}: BotaoAdicionarCarrinhoProps) {
    const [aviso, setAviso] = useState<string | null>(null);
    const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (temporizador.current) clearTimeout(temporizador.current);
        };
    }, []);

    function mostrarAviso(texto: string) {
        setAviso(texto);
        if (temporizador.current) clearTimeout(temporizador.current);
        temporizador.current = setTimeout(() => setAviso(null), DURACAO_FEEDBACK_MS);
    }

    function aoClicar() {
        if (!disponivel) return;

        const jaNoCarrinho = usarCarrinho
            .getState()
            .itens.some((item) => item.id === id);

        if (jaNoCarrinho) {
            mostrarAviso("Já está no carrinho");
            return;
        }

        usarCarrinho.getState().adicionarItem(id, 1);
        mostrarAviso("Adicionado ao carrinho!");
    }

    return (
        <button
            type="button"
            className={className}
            onClick={aoClicar}
            disabled={!disponivel}
        >
            {!disponivel ? (
                "Produto indisponível"
            ) : aviso ? (
                <>
                    <FontAwesomeIcon icon={faCheck} /> {aviso}
                </>
            ) : (
                <>
                    <FontAwesomeIcon icon={faCartShopping} /> Adicionar ao carrinho
                </>
            )}
        </button>
    );
}
