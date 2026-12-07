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
    desconto_percentual: 0,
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
            screen.getByText("Produto indisponível", { selector: "p" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /Produto indisponível/i })
        ).toBeDisabled();
        expect(screen.queryByText(/Estoque:/)).not.toBeInTheDocument();
    });

    it("permite comprar quando há estoque disponível", () => {
        render(<CardProduto produto={{ ...produtoBase, estoque: 3 }} />);

        expect(screen.getByText("Estoque: 3")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Comprar agora/i })).toBeEnabled();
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
