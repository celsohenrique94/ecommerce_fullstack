import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    buscarProdutos: vi.fn(),
    buscarCategorias: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push }),
}));

vi.mock("next/image", () => ({
    default: ({ src, alt }: { src: string; alt: string }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} />
    ),
}));

vi.mock("next/link", () => ({
    default: ({
        href,
        children,
        onClick,
    }: {
        href: string;
        children: React.ReactNode;
        onClick?: () => void;
    }) => (
        <a href={href} onClick={onClick}>
            {children}
        </a>
    ),
}));

vi.mock("@/lib/dados/produto", () => ({
    buscarProdutos: mocks.buscarProdutos,
}));

vi.mock("@/lib/dados/categoria", () => ({
    buscarCategorias: mocks.buscarCategorias,
}));

import { BarraBuscaInicial } from "../BarraBuscaInicial";
import { CampoBuscaInicial } from "../CampoBuscaInicial";

const produtosDeTeste = [
    {
        id: 1,
        nome: "Ração Premium Cães",
        descricao: "Ração completa",
        slug: "racao-premium-caes",
        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
        preco_centavos: 10000,
        desconto_percentual: 15,
        categoria_id: 1,
    },
    {
        id: 2,
        nome: "Aquário 20L",
        descricao: "Com filtro",
        slug: "aquario-20l",
        url_imagem: "https://res.cloudinary.com/demo/image/upload/aquario.png",
        preco_centavos: 20000,
        desconto_percentual: 0,
        categoria_id: 2,
    },
];

const categoriasDeTeste = [
    { id: 1, nome: "Rações" },
    { id: 2, nome: "Aquarismo" },
];

describe("CampoBuscaInicial", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("mostra sugestões ao digitar 2 ou mais caracteres com preço com desconto e link para todos os resultados", async () => {
        const user = userEvent.setup();

        render(
            <CampoBuscaInicial
                produtos={produtosDeTeste}
                categorias={categoriasDeTeste}
            />
        );

        const campo = screen.getByRole("searchbox", { name: "Buscar produtos na loja" });
        await user.type(campo, "racao");

        expect(screen.getByRole("region", { name: "Sugestões de produtos" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Ração Premium Cães/i })).toHaveAttribute(
            "href",
            "/produto/racao-premium-caes"
        );
        expect(screen.getByText("-15%")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Ver todos os resultados (1)" })).toHaveAttribute(
            "href",
            "/produto?busca=racao"
        );

        fireEvent.keyDown(campo, { key: "Escape" });
        expect(
            screen.queryByRole("region", { name: "Sugestões de produtos" })
        ).not.toBeInTheDocument();
    });

    it("redireciona para /produto?busca=... ao enviar o formulário", async () => {
        const user = userEvent.setup();

        render(
            <CampoBuscaInicial
                produtos={produtosDeTeste}
                categorias={categoriasDeTeste}
            />
        );

        await user.type(
            screen.getByRole("searchbox", { name: "Buscar produtos na loja" }),
            "aquario"
        );
        await user.click(screen.getByRole("button", { name: "Buscar" }));

        expect(mocks.push).toHaveBeenCalledWith("/produto?busca=aquario");
    });
});

describe("BarraBuscaInicial", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("mantém a barra de busca funcional sem derrubar a home quando o banco falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.buscarProdutos.mockRejectedValue(new Error("db offline"));
        mocks.buscarCategorias.mockResolvedValue([]);

        render(await BarraBuscaInicial());

        expect(
            screen.getByRole("searchbox", { name: "Buscar produtos na loja" })
        ).toBeInTheDocument();
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
