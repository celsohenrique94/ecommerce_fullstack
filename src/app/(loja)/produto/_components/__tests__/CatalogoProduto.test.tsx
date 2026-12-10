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
        desconto_percentual: 0,
        categoria_id: 1,
        slug: "racao-de-caes",
        estoque: 2,
    },
    {
        id: 2,
        nome: "Bifinho",
        url_imagem: "https://exemplo.com/bifinho.png",
        preco_centavos: 500,
        desconto_percentual: 0,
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

    it("filtra somente produtos em promoção ordenados por maior desconto em Ofertas", () => {
        searchParamsMock.current = new URLSearchParams("categoria=ofertas");
        const produtosComPromocao = [
            { ...produtos[0], desconto_percentual: 10 },
            { ...produtos[1], desconto_percentual: 0 },
            {
                id: 3,
                nome: "Aquário 40L",
                url_imagem: "https://exemplo.com/aquario.png",
                preco_centavos: 25000,
                desconto_percentual: 30,
                categoria_id: 1,
                slug: "aquario-40l",
                estoque: 0,
            },
        ];

        render(<CatalogoProduto produtos={produtosComPromocao} categorias={categorias} />);

        const cardsExibidos = screen
            .getAllByText(/Aquário 40L|Ração de Cães/)
            .map((elemento) => elemento.textContent);

        expect(cardsExibidos).toEqual(["Aquário 40L", "Ração de Cães"]);
        expect(screen.queryByText("Bifinho")).not.toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Botão da categoria Ofertas" })
        ).toHaveClass("bg-botao-destaque");
        expect(screen.getByRole("button", { name: "Botão categoria" })).not.toHaveClass(
            "bg-botao-destaque"
        );
    });

    it("exibe mensagem amigável quando não há produtos em promoção", () => {
        searchParamsMock.current = new URLSearchParams("categoria=ofertas");

        renderizarCatalogo();

        expect(
            screen.getByText("Nenhum produto em promoção no momento")
        ).toBeInTheDocument();
        expect(screen.queryByText("Ração de Cães")).not.toBeInTheDocument();
    });

    it("atualiza a URL ao clicar em Ofertas e limpa ao clicar novamente", () => {
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.click(
            screen.getByRole("button", { name: "Botão da categoria Ofertas" })
        );
        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto?categoria=ofertas");

        cleanup();
        searchParamsMock.current = new URLSearchParams("categoria=ofertas");
        renderizarCatalogo();

        fireEvent.click(
            screen.getByRole("button", { name: "Botão da categoria Ofertas" })
        );
        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto");
    });

    it("seleciona Ofertas pelo select do celular", () => {
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        fireEvent.change(
            screen.getByRole("combobox", { name: "Filtrar por categoria" }),
            { target: { value: "ofertas" } }
        );

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto?categoria=ofertas");
    });

    it("filtra produtos pela busca da URL ignorando acentos e tolerando erro de digitação", () => {
        searchParamsMock.current = new URLSearchParams("busca=rakao");

        renderizarCatalogo();

        expect(screen.getByText("Ração de Cães")).toBeInTheDocument();
        expect(screen.queryByText("Bifinho")).not.toBeInTheDocument();
        expect(screen.getByText("1 produto")).toBeInTheDocument();
    });

    it("atualiza a URL ao digitar na busca e exibe estado vazio com botão para limpar filtros", () => {
        const substituirUrl = vi
            .spyOn(window.history, "replaceState")
            .mockImplementation(() => {});

        renderizarCatalogo();

        const campoBusca = screen.getByRole("searchbox", { name: "Buscar produtos" });
        fireEvent.change(campoBusca, { target: { value: "inexistente" } });

        expect(substituirUrl).toHaveBeenCalledWith(null, "", "/produto?busca=inexistente");
        expect(screen.getByText("Nenhum produto encontrado")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

        expect(substituirUrl).toHaveBeenLastCalledWith(null, "", "/produto");
        expect(screen.getByText("Ração de Cães")).toBeInTheDocument();
        expect(screen.getByText("Bifinho")).toBeInTheDocument();
    });

    it("ordena produtos por menor preço e maior preço considerando desconto", () => {
        const produtosComDesconto = [
            { ...produtos[0], preco_centavos: 1000, desconto_percentual: 60 }, // efetivo: 399
            { ...produtos[1], preco_centavos: 500, desconto_percentual: 0 }, // efetivo: 500
        ];

        render(<CatalogoProduto produtos={produtosComDesconto} categorias={categorias} />);

        fireEvent.change(screen.getByRole("combobox", { name: "Ordenar produtos" }), {
            target: { value: "menor-preco" },
        });

        expect(
            screen.getAllByText(/Ração de Cães|Bifinho/).map((el) => el.textContent)
        ).toEqual(["Ração de Cães", "Bifinho"]);

        fireEvent.change(screen.getByRole("combobox", { name: "Ordenar produtos" }), {
            target: { value: "maior-preco" },
        });

        expect(
            screen.getAllByText(/Ração de Cães|Bifinho/).map((el) => el.textContent)
        ).toEqual(["Bifinho", "Ração de Cães"]);
    });

    it("pagina produtos de 12 em 12 com botão Carregar mais e reinicia ao alterar ordenação", () => {
        const muitosProdutos = Array.from({ length: 15 }, (_, indice) => {
            const numero = String(indice + 1).padStart(2, "0");
            return {
                id: indice + 1,
                nome: `Produto ${numero}`,
                url_imagem: `https://exemplo.com/produto-${numero}.png`,
                preco_centavos: (indice + 1) * 1000,
                desconto_percentual: 0,
                categoria_id: 1,
                slug: `produto-${numero}`,
                estoque: 5,
            };
        });

        render(<CatalogoProduto produtos={muitosProdutos} categorias={categorias} />);

        expect(screen.getByText("Produto 01")).toBeInTheDocument();
        expect(screen.getByText("Produto 12")).toBeInTheDocument();
        expect(screen.queryByText("Produto 13")).not.toBeInTheDocument();
        expect(screen.getByText("Mostrando 12 de 15 produtos")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

        expect(screen.getByText("Produto 15")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();

        fireEvent.change(screen.getByRole("combobox", { name: "Ordenar produtos" }), {
            target: { value: "maior-preco" },
        });

        expect(screen.getByText("Mostrando 12 de 15 produtos")).toBeInTheDocument();
        expect(screen.getByText("Produto 15")).toBeInTheDocument();
        expect(screen.queryByText("Produto 01")).not.toBeInTheDocument();
    });
});
