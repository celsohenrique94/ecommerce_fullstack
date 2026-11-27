'use client'

import { useEffect } from "react";
import { usarCarrinho } from "@/lib/carrinho/carrinho";

export function LimparCarrinho() {
    useEffect(() => {
        usarCarrinho.setState({ itens: [] }); // Limpa o carrinho após a conclusão da transação
    }, []);

    return null;
}