'use client'

import { buscarProdutosPorId } from "@/lib/acoes/produtos";
import { usarCarrinho } from "@/lib/carrinho/carrinho";
import { useEffect, useState } from "react";

export function ExibirPedidos() {
    const itens = usarCarrinho((estado) => estado.itens);

    const [dados, setDados] = useState<Awaited<ReturnType<typeof buscarProdutosPorId>>>([]);
    
    useEffect(() => {
        if (itens.length === 0) return;

        async function carregar() {
            const produtos = await buscarProdutosPorId(itens.map((item) => item.id));
            setDados(produtos);
        }
        carregar();
    }, [itens]);

    return (
        <p></p>
    );
}