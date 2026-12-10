import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    adicionarItem: vi.fn(),
    estadoCarrinho: {
        itens: [] as { id: number; quantidade: number }[],
        adicionarItem: (id: number, quantidade?: number) => {
            mocks.adicionarItem(id, quantidade);
            mocks.estadoCarrinho.itens.push({ id, quantidade: quantidade ?? 1 });
        },
    },
}));

vi.mock("next/image", () => ({
    default: (props: Record<string, unknown>) => {
        const { src, alt } = props;
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={String(src)} alt={String(alt)} />;
    },
}));

vi.mock("next/link", () => ({
    default: ({ href, children }: { href: string; children: React.ReactNode }) => (
        <a href={href}>{children}</a>
    ),
}));

vi.mock("@/components/BotaoFavorito", () => ({
    BotaoFavorito: ({ produtoId }: { produtoId: number }) => (
        <button type="button" data-testid={`botao-favorito-${produtoId}`}>
            Favoritar
        </button>
    ),
}));

vi.mock("@/lib/carrinho/carrinho", () => {
    const usarCarrinho = (selector: (estado: typeof mocks.estadoCarrinho) => unknown) =>
        selector(mocks.estadoCarrinho);
    usarCarrinho.getState = () => mocks.estadoCarrinho;
    return { usarCarrinho };
});

import { CardProduto } from "../CardProduto";

const produtoBase = {
    id: 1,
    nome: "Racao Premium",
    url_imagem: "https://exemplo.com/racao.png",
    preco_centavos: 5000,
    desconto_percentual: 0,
    slug: "racao-premium",
};

describe("CardProduto", () => {
    beforeEach(() => {
        mocks.adicionarItem.mockReset();
        mocks.estadoCarrinho.itens = [];
    });

    afterEach(() => {
        vi.useRealTimers();
        cleanup();
    });

    it("mantém o produto visível e bloqueia a adição quando está sem estoque", () => {
        render(<CardProduto produto={{ ...produtoBase, estoque: 0 }} />);

        expect(screen.getByText("Racao Premium")).toBeInTheDocument();
        expect(
            screen.getByText("Produto indisponível", { selector: "p" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /Produto indisponível/i })
        ).toBeDisabled();
        expect(screen.queryByText(/Estoque:/)).not.toBeInTheDocument();
    });

    it("adiciona ao carrinho, exibe feedback temporário e volta ao texto original", () => {
        vi.useFakeTimers();
        render(<CardProduto produto={{ ...produtoBase, estoque: 3 }} />);

        expect(screen.getByText("Estoque: 3")).toBeInTheDocument();

        const botao = screen.getByRole("button", { name: /Adicionar ao carrinho/i });
        expect(botao).toBeEnabled();

        fireEvent.click(botao);
        expect(mocks.adicionarItem).toHaveBeenCalledWith(1, 1);
        expect(botao).toHaveTextContent("Adicionado ao carrinho!");

        act(() => {
            vi.advanceTimersByTime(2_000);
        });
        expect(botao).toHaveTextContent("Adicionar ao carrinho");

        fireEvent.click(botao);
        expect(botao).toHaveTextContent("Já está no carrinho");
    });

    it("exibe apenas o preço normal quando não há desconto", () => {
        render(<CardProduto produto={{ ...produtoBase, estoque: 3 }} />);

        expect(screen.getByText(/R\$\s*50,00/)).toBeInTheDocument();
        expect(screen.queryByText(/-\d+%/)).not.toBeInTheDocument();
    });

    it("exibe preço original riscado, preço com desconto e badge quando em promoção", () => {
        render(
            <CardProduto
                produto={{ ...produtoBase, desconto_percentual: 20, estoque: 3 }}
            />
        );

        expect(screen.getByText(/R\$\s*50,00/)).toHaveClass("line-through");
        expect(screen.getByText(/R\$\s*39,99/)).toBeInTheDocument();
        expect(screen.getByText("-20%")).toBeInTheDocument();
    });
});
