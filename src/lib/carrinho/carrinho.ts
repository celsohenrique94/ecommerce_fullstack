import { create } from "zustand";
import { persist } from "zustand/middleware";

type Item = {
    id: number;
    quantidade: number;
}

type EstadoCarrinho = {
    itens: Item[];
    adicionarItem: (id: number, quantidade?: number) => void;
    aumentar: (id: number) => void;
    diminuir: (id: number) => void;
    removerItemCarrinho: (id: number) => void;
}

export const usarCarrinho = create<EstadoCarrinho>()(
    persist(
        (set) => ({
            itens: [],
            adicionarItem: (id, quantidade = 1) =>
                set((estado) => {
                    const verificarProdutoCarrinho = estado.itens.some((item) => item.id === id);
                    if (verificarProdutoCarrinho) return estado;
                    return { itens: [...estado.itens, { id, quantidade: quantidade }] }
                }),
            aumentar: (id) =>
                set((estado) => ({
                    itens: estado.itens.map((item) =>
                        item.id === id ? { ...item, quantidade: item.quantidade + 1 } : item
                    ),
                })),
            diminuir: (id) =>
                set((estado) => ({
                    itens: estado.itens.map((item) =>
                        item.id === id && item.quantidade > 1
                            ? { ...item, quantidade: item.quantidade - 1 }
                            : item
                    ),
                })),
            removerItemCarrinho: (id) =>
                set((estado) => ({
                    itens: estado.itens.filter((item) => item.id !== id),
                })),
        }),
        {
            name: "carrinho",
        }
    )
)