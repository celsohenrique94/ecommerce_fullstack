import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const estadoAuth = vi.hoisted(() => ({
    atual: { isLoaded: true, isSignedIn: false } as {
        isLoaded: boolean;
        isSignedIn: boolean | undefined;
    },
}));

vi.mock("@clerk/nextjs", () => ({
    useAuth: () => estadoAuth.atual,
    UserButton: () => <button type="button">Conta do usuário</button>,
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

import { usarCarrinho } from "@/lib/carrinho/carrinho";

import { Header } from "../Header";

describe("Header", () => {
    beforeEach(() => {
        estadoAuth.atual = { isLoaded: true, isSignedIn: false };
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
        expect(screen.queryByText("Login")).not.toBeInTheDocument();
        expect(screen.queryByTestId("conta-carregando")).not.toBeInTheDocument();
    });

    it("mostra o login e esconde pedidos para visitante", () => {
        render(<Header />);

        expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
        expect(screen.queryByRole("button", { name: "Conta do usuário" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Meus Pedidos" })).not.toBeInTheDocument();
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
});
