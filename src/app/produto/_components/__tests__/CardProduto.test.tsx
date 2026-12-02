import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

vi.mock("@/lib/acoes/pedidos", () => ({
    criarPedido: vi.fn(),
}));

vi.mock("@/lib/carrinho/carrinho", () => {
    const estadoCarrinho = { itens: [] as { id: number; quantidade: number }[] };
    const usarCarrinho = (selector: (estado: typeof estadoCarrinho) => unknown) =>
        selector(estadoCarrinho);
    usarCarrinho.getState = () => estadoCarrinho;
    return { usarCarrinho };
});

import { CardProduto } from "../CardProduto";

const produtoBase = {
    id: 1,
    nome: "Racao Premium",
    url_imagem: "https://exemplo.com/racao.png",
    preco_centavos: 5000,
    slug: "racao-premium",
};

describe("CardProduto", () => {
    afterEach(() => {
        cleanup();
    });

    it("mantém o produto visível e bloqueia a compra quando está sem estoque", () => {
        render(<CardProduto produto={{ ...produtoBase, estoque: 0 }} />);

        expect(screen.getByText("Racao Premium")).toBeInTheDocument();
        expect(
            screen.getByText("Produto indisponível", { selector: "p.estoqueProduto" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /Produto indisponível/i })
        ).toBeDisabled();
        expect(screen.queryByText(/Unidades disponíveis/)).not.toBeInTheDocument();
    });

    it("permite comprar quando há estoque disponível", () => {
        render(<CardProduto produto={{ ...produtoBase, estoque: 3 }} />);

        expect(screen.getByText("Unidades disponíveis: 3")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Comprar agora/i })).toBeEnabled();
    });
});
