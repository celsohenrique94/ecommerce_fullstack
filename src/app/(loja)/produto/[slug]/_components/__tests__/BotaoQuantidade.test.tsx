import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    adicionarItem: vi.fn(),
    definirQuantidade: vi.fn(),
    estadoCarrinho: {
        itens: [] as { id: number; quantidade: number }[],
        adicionarItem: (id: number, quantidade?: number) => {
            mocks.adicionarItem(id, quantidade);
            mocks.estadoCarrinho.itens.push({ id, quantidade: quantidade ?? 1 });
        },
        definirQuantidade: (id: number, quantidade: number) => {
            mocks.definirQuantidade(id, quantidade);
            mocks.estadoCarrinho.itens = mocks.estadoCarrinho.itens.map((item) =>
                item.id === id ? { ...item, quantidade } : item
            );
        },
    },
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/lib/carrinho/carrinho", () => {
    const usarCarrinho = (selector: (estado: typeof mocks.estadoCarrinho) => unknown) =>
        selector(mocks.estadoCarrinho);
    usarCarrinho.getState = () => mocks.estadoCarrinho;
    return { usarCarrinho };
});

import { BotaoQuantidade } from "../BotaoQuantidade";

describe("BotaoQuantidade", () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.adicionarItem.mockReset();
        mocks.definirQuantidade.mockReset();
        mocks.estadoCarrinho.itens = [];
    });

    afterEach(() => {
        cleanup();
    });

    it("adiciona a quantidade escolhida ao carrinho e redireciona ao clicar em Comprar agora", async () => {
        const user = userEvent.setup();
        render(<BotaoQuantidade id={7} estoque={5} />);

        await user.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
        await user.click(screen.getByRole("button", { name: /Comprar agora/i }));

        expect(mocks.adicionarItem).toHaveBeenCalledWith(7, 2);
        expect(mocks.push).toHaveBeenCalledWith("/carrinho");
    });

    it("atualiza a quantidade no carrinho e redireciona quando o produto já está lá", async () => {
        const user = userEvent.setup();
        mocks.estadoCarrinho.itens = [{ id: 7, quantidade: 1 }];
        render(<BotaoQuantidade id={7} estoque={5} />);

        await user.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
        await user.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
        await user.click(screen.getByRole("button", { name: /Comprar agora/i }));

        expect(mocks.adicionarItem).not.toHaveBeenCalled();
        expect(mocks.definirQuantidade).toHaveBeenCalledWith(7, 3);
        expect(mocks.push).toHaveBeenCalledWith("/carrinho");
    });
});
