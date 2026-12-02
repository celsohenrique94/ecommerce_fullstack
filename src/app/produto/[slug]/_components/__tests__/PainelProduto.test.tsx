import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
    default: (props: Record<string, unknown>) => {
        const { src, alt } = props;
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={String(src)} alt={String(alt)} />;
    },
}));

vi.mock("../BotaoQuantidade", () => ({
    BotaoQuantidade: () => <div data-testid="seletor-quantidade" />,
}));

import { PainelProduto } from "../PainelProduto";

const produtoBase = {
    id: 1,
    nome: "Racao Premium",
    url_imagem: "https://exemplo.com/racao.png",
    preco_centavos: 5000,
    descricao: "Racao para caes adultos",
};

describe("PainelProduto", () => {
    afterEach(() => {
        cleanup();
    });

    it("mostra produto indisponível e esconde a compra quando está sem estoque", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, estoque: 0 }}
                informacoesProduto={{}}
            />
        );

        expect(screen.getByText("Produto indisponível")).toBeInTheDocument();
        expect(screen.queryByTestId("seletor-quantidade")).not.toBeInTheDocument();
    });

    it("mostra o seletor de quantidade quando há estoque", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, estoque: 4 }}
                informacoesProduto={{}}
            />
        );

        expect(screen.getByTestId("seletor-quantidade")).toBeInTheDocument();
        expect(screen.queryByText("Produto indisponível")).not.toBeInTheDocument();
    });
});
