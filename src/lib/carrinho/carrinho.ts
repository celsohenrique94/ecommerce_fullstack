import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ItemDoCarrinho {
    id: number;
    quantidade: number;
};

interface EstadoDoCarrinho {
    itens: ItemDoCarrinho[];
    adicionarItem: (id: number, quantidade?: number) => void;
    definirQuantidade: (id: number, quantidade: number) => void;
    aumentarQuantidade: (id: number) => void;
    diminuirQuantidade: (id: number) => void;
    removerItemCarrinho: (id: number) => void;
};

export const usarCarrinho = create<EstadoDoCarrinho>()(
    persist(
        (set) => ({
            itens: [],

            adicionarItem: (id, quantidade = 1) =>
                set((estadoAtualDoCarrinho) => {
                    const produtoJaEstaNoCarrinho = estadoAtualDoCarrinho.itens.some(
                        (itemDoCarrinho) => itemDoCarrinho.id === id
                    );

                    if (produtoJaEstaNoCarrinho) return estadoAtualDoCarrinho;

                    return {
                        itens: [...estadoAtualDoCarrinho.itens, { id, quantidade }],
                    };
                }),

            definirQuantidade: (id, quantidade) =>
                set((estadoAtualDoCarrinho) => {
                    const quantidadeValida = Math.max(1, Math.floor(quantidade));
                    return {
                        itens: estadoAtualDoCarrinho.itens.map((itemDoCarrinho) =>
                            itemDoCarrinho.id === id
                                ? { ...itemDoCarrinho, quantidade: quantidadeValida }
                                : itemDoCarrinho
                        ),
                    };
                }),

            aumentarQuantidade: (id) =>
                set((estadoAtualDoCarrinho) => ({
                    itens: estadoAtualDoCarrinho.itens.map((itemDoCarrinho) =>
                        itemDoCarrinho.id === id
                            ? { ...itemDoCarrinho, quantidade: itemDoCarrinho.quantidade + 1 }
                            : itemDoCarrinho
                    ),
                })),

            diminuirQuantidade: (id) =>
                set((estadoAtualDoCarrinho) => ({
                    itens: estadoAtualDoCarrinho.itens.map((itemDoCarrinho) =>
                        itemDoCarrinho.id === id && itemDoCarrinho.quantidade > 1
                            ? { ...itemDoCarrinho, quantidade: itemDoCarrinho.quantidade - 1 }
                            : itemDoCarrinho
                    ),
                })),

            removerItemCarrinho: (id) =>
                set((estadoAtualDoCarrinho) => ({
                    itens: estadoAtualDoCarrinho.itens.filter(
                        (itemDoCarrinho) => itemDoCarrinho.id !== id
                    ),
                })),
        }),
        {
            name: "carrinho",
        }
    )
);