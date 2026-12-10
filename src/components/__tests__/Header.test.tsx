import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const estadoAuth = vi.hoisted(() => ({
    atual: { isLoaded: true, isSignedIn: false } as {
        isLoaded: boolean;
        isSignedIn: boolean | undefined;
    },
    pathname: "/",
}));

vi.mock("@clerk/nextjs", () => ({
    useAuth: () => estadoAuth.atual,
    UserButton: () => <button type="button">Conta do usuário</button>,
}));

vi.mock("next/navigation", () => ({
    usePathname: () => estadoAuth.pathname,
}));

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

import { usarCarrinho } from "@/lib/carrinho/carrinho";

import { Header } from "../Header";

describe("Header", () => {
    beforeEach(() => {
        estadoAuth.atual = { isLoaded: true, isSignedIn: false };
        estadoAuth.pathname = "/";
        usarCarrinho.setState({ itens: [] });
    });

    afterEach(() => {
        cleanup();
    });

    it("reserva o espaço da conta enquanto o Clerk carrega", () => {
        estadoAuth.atual = { isLoaded: false, isSignedIn: undefined };

        render(<Header />);

        expect(screen.getByTestId("conta-carregando")).toBeInTheDocument();
        expect(screen.queryByText("Login")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Conta do usuário" })).not.toBeInTheDocument();
    });

    it("mostra o usuário logado e o link de pedidos", () => {
        estadoAuth.atual = { isLoaded: true, isSignedIn: true };

        render(<Header />);

        expect(screen.getByRole("button", { name: "Conta do usuário" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Meus Pedidos" })).toHaveAttribute(
            "href",
            "/meus-pedidos"
        );
        expect(screen.getByRole("link", { name: "Favoritos" })).toHaveAttribute(
            "href",
            "/favoritos"
        );
        expect(screen.queryByText("Login")).not.toBeInTheDocument();
        expect(screen.queryByTestId("conta-carregando")).not.toBeInTheDocument();
    });

    it("mostra o login e esconde pedidos para visitante", () => {
        render(<Header />);

        expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
        expect(screen.queryByRole("button", { name: "Conta do usuário" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Meus Pedidos" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Favoritos" })).not.toBeInTheDocument();
        expect(screen.queryByTestId("conta-carregando")).not.toBeInTheDocument();
        expect(screen.queryByTestId("contador-carrinho")).not.toBeInTheDocument();
    });

    it("exibe no botão Carrinho a quantidade de itens distintos", () => {
        usarCarrinho.setState({
            itens: [
                { id: 1, quantidade: 2 },
                { id: 2, quantidade: 1 },
            ],
        });

        render(<Header />);

        expect(screen.getByTestId("contador-carrinho")).toHaveTextContent("2");
    });

    it("exibe 99+ quando há mais de 99 itens distintos no carrinho", () => {
        usarCarrinho.setState({
            itens: Array.from({ length: 100 }, (_, indice) => ({
                id: indice + 1,
                quantidade: 1,
            })),
        });

        render(<Header />);

        expect(screen.getByTestId("contador-carrinho")).toHaveTextContent("99+");
    });

    it("mantém a barra fixa com a logo da loja e destaca a página ativa", () => {
        estadoAuth.pathname = "/produto";
        render(<Header />);

        const cabecalho = screen.getByRole("banner");
        expect(cabecalho).toHaveClass("sticky", "top-0");
        expect(
            screen.getAllByRole("link", { name: "PetShop Store - Página inicial" }).length
        ).toBeGreaterThanOrEqual(1);
        expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute(
            "aria-current",
            "page"
        );
        expect(screen.getByRole("link", { name: "Página Inicial" })).not.toHaveAttribute(
            "aria-current"
        );
        expect(screen.queryByAltText("Foto PetShop")).not.toBeInTheDocument();
    });

    it("abre e fecha o menu hambúrguer mobile com os links de navegação", () => {
        estadoAuth.atual = { isLoaded: true, isSignedIn: true };
        render(<Header />);

        expect(screen.queryByRole("navigation", { name: "Menu mobile" })).not.toBeInTheDocument();

        const botaoAbrir = screen.getByRole("button", { name: "Abrir menu" });
        expect(botaoAbrir).toHaveAttribute("aria-expanded", "false");

        fireEvent.click(botaoAbrir);

        const menuMobile = screen.getByRole("navigation", { name: "Menu mobile" });
        expect(menuMobile).toBeInTheDocument();
        expect(within(menuMobile).getByRole("link", { name: "Página Inicial" })).toHaveAttribute(
            "href",
            "/"
        );
        expect(within(menuMobile).getByRole("link", { name: "Produtos" })).toHaveAttribute(
            "href",
            "/produto"
        );
        expect(within(menuMobile).getByRole("link", { name: "Meus Pedidos" })).toHaveAttribute(
            "href",
            "/meus-pedidos"
        );
        expect(within(menuMobile).getByRole("link", { name: "Favoritos" })).toHaveAttribute(
            "href",
            "/favoritos"
        );

        fireEvent.click(screen.getByRole("button", { name: "Fechar menu" }));
        expect(screen.queryByRole("navigation", { name: "Menu mobile" })).not.toBeInTheDocument();
    });
});
