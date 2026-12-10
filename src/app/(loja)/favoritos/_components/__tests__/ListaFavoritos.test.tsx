import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
    default: ({
        href,
        children,
        ...props
    }: {
        href: string;
        children: React.ReactNode;
        [chave: string]: unknown;
    }) => (
        <a href={href} {...props}>
            {children}
        </a>
    ),
}));

vi.mock("@/app/(loja)/produto/_components/CardProduto", () => ({
    CardProduto: ({
        produto,
        aoAlterarFavorito,
    }: {
        produto: { id: number; nome: string };
        aoAlterarFavorito?: (favoritado: boolean) => void;
    }) => (
        <div>
            <span>{produto.nome}</span>
            <button type="button" onClick={() => aoAlterarFavorito?.(false)}>
                Desfavoritar {produto.nome}
            </button>
        </div>
    ),
}));

import { usarFavoritos } from "@/lib/favoritos/favoritos";

import { ListaFavoritos } from "../ListaFavoritos";

describe("ListaFavoritos", () => {
    beforeEach(() => {
        usarFavoritos.getState().limpar();
    });

    afterEach(() => {
        cleanup();
    });

    it("exibe estado vazio com link para o catálogo quando não há produtos favoritados", () => {
        render(<ListaFavoritos produtosIniciais={[]} />);

        expect(
            screen.getByRole("heading", { name: "Sua lista de favoritos está vazia" })
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Explorar produtos" })).toHaveAttribute(
            "href",
            "/produto"
        );
    });

    it("lista os produtos favoritados e remove o card da tela ao desfavoritar", () => {
        render(
            <ListaFavoritos
                produtosIniciais={[
                    {
                        id: 1,
                        nome: "Ração Cães",
                        slug: "racao-caes",
                        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
                        preco_centavos: 9000,
                        desconto_percentual: 0,
                        estoque: 5,
                    },
                ]}
            />
        );

        expect(screen.getByRole("heading", { name: "Meus Favoritos" })).toBeInTheDocument();
        expect(screen.getByText("1 produto salvo")).toBeInTheDocument();
        expect(screen.getByText("Ração Cães")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Desfavoritar Ração Cães" }));

        expect(screen.queryByText("Ração Cães")).not.toBeInTheDocument();
        expect(
            screen.getByRole("heading", { name: "Sua lista de favoritos está vazia" })
        ).toBeInTheDocument();
    });
});
