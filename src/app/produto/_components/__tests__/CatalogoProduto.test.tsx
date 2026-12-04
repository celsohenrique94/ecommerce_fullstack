import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const searchParamsMock = vi.hoisted(() => ({
    current: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
    useSearchParams: () => searchParamsMock.current,
}));

vi.mock("../CardProduto", () => ({
    CardProduto: ({ produto }: { produto: { nome: string } }) => <div>{produto.nome}</div>,
}));

import { CatalogoProduto } from "../CatalogoProduto";

const categorias = [
    { id: 1, nome: "Rações", slug: "racoes" },
    { id: 2, nome: "Petiscos", slug: "petiscos" },
];

const produtos = [
    {
        id: 1,
        nome: "Ração de Cães",
        url_imagem: "https://exemplo.com/racao.png",
        preco_centavos: 1000,
        categoria_id: 1,
        slug: "racao-de-caes",
        estoque: 2,
    },
    {
        id: 2,
        nome: "Bifinho",
        url_imagem: "https://exemplo.com/bifinho.png",
        preco_centavos: 500,
        categoria_id: 2,
        slug: "bifinho",
        estoque: 3,
    },
];

function renderizarCatalogo() {
    return render(<CatalogoProduto produtos={produtos} categorias={categorias} />);
}

describe("CatalogoProduto", () => {
    beforeEach(() => {
        searchParamsMock.current = new URLSearchParams();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("filtra os produtos e destaca o menu pela categoria da URL", () => {
        searchParamsMock.current = new URLSearchParams("categoria=racoes");

        renderizarCatalogo();

        expect(screen.getByText("Ração de Cães")).toBeInTheDocument();
        expect(screen.queryByText("Bifinho")).not.toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Botão da categoria Rações" })
        ).toHaveClass("bg-botao-destaque");
    });

    it("exibe todos os produtos quando a URL não informa categoria", () => {
        renderizarCatalogo();

        expect(screen.getByText("Ração de Cães")).toBeInTheDocument();
        expect(screen.getByText("Bifinho")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Botão categoria" })).toHaveClass(
            "bg-botao-destaque"
        );
    });

    it("ignora uma categoria inexistente na URL", () => {
        searchParamsMock.current = new URLSearchParams("categoria=inexistente");

        renderizarCatalogo();

        expect(screen.getByText("Ração de Cães")).toBeInTheDocument();
        expect(screen.getByText("Bifinho")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Botão categoria" })).toHaveClass(
            "bg-botao-destaque"
        );
    });

    it("atualiza a URL ao selecionar outra categoria", () => {
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.click(
            screen.getByRole("button", { name: "Botão da categoria Petiscos" })
        );

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto?categoria=petiscos");
    });

    it("limpa o filtro ao clicar na categoria ativa", () => {
        searchParamsMock.current = new URLSearchParams("categoria=racoes");
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.click(
            screen.getByRole("button", { name: "Botão da categoria Rações" })
        );

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto");
    });

    it("filtra pela categoria escolhida no select do celular", () => {
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.change(
            screen.getByRole("combobox", { name: "Filtrar por categoria" }),
            { target: { value: "2" } }
        );

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto?categoria=petiscos");
    });

    it("limpa o filtro ao escolher todas as categorias no select do celular", () => {
        searchParamsMock.current = new URLSearchParams("categoria=racoes");
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.change(
            screen.getByRole("combobox", { name: "Filtrar por categoria" }),
            { target: { value: "" } }
        );

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto");
    });
});
