import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
    default: (props: Record<string, unknown>) => {
        const { src, alt } = props;
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={String(src)} alt={String(alt)} />;
    },
}));

vi.mock("@/components/BotaoFavorito", () => ({
    BotaoFavorito: ({ produtoId }: { produtoId: number }) => (
        <button type="button" data-testid={`botao-favorito-${produtoId}`}>
            Favoritar
        </button>
    ),
}));

vi.mock("../BotaoQuantidade", () => ({
    BotaoQuantidade: () => <div data-testid="seletor-quantidade" />,
}));

vi.mock("../AvaliacoesProduto", () => ({
    AvaliacoesProduto: () => <div data-testid="secao-avaliacoes" />,
}));

import { PainelProduto } from "../PainelProduto";

const produtoBase = {
    id: 1,
    nome: "Racao Premium",
    url_imagem: "https://exemplo.com/racao.png",
    preco_centavos: 5000,
    desconto_percentual: 0,
    descricao: "Racao para caes adultos",
};

const propriedadesAvaliacoes = {
    avaliacoes: [],
    mediaDasNotas: null,
    totalDeAvaliacoes: 0,
    usuarioPodeAvaliar: false,
    mensagemCarregamentoAvaliacoes: null,
};

describe("PainelProduto", () => {
    afterEach(() => {
        cleanup();
    });

    it("mostra produto indisponivel e esconde a compra quando esta sem estoque", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, estoque: 0 }}
                informacoesProduto={{}}
                {...propriedadesAvaliacoes}
            />
        );

        expect(screen.getByText("Produto indisponível")).toBeInTheDocument();
        expect(screen.queryByTestId("seletor-quantidade")).not.toBeInTheDocument();
    });

    it("mostra o seletor de quantidade quando ha estoque", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, estoque: 4 }}
                informacoesProduto={{}}
                {...propriedadesAvaliacoes}
            />
        );

        expect(screen.getByTestId("seletor-quantidade")).toBeInTheDocument();
        expect(screen.queryByText("Produto indisponível")).not.toBeInTheDocument();
    });

    it("exibe preço original riscado, preço com desconto e badge quando em promoção", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, desconto_percentual: 20, estoque: 4 }}
                informacoesProduto={{}}
                {...propriedadesAvaliacoes}
            />
        );

        expect(screen.getByText(/R\$\s*50,00/)).toHaveClass("line-through");
        expect(screen.getByText(/R\$\s*39,99/)).toBeInTheDocument();
        expect(screen.getByText("-20%")).toBeInTheDocument();
    });

    it("não exibe badge de desconto quando o desconto é zero", () => {
        render(
            <PainelProduto
                produto={{ ...produtoBase, estoque: 4 }}
                informacoesProduto={{}}
                {...propriedadesAvaliacoes}
            />
        );

        expect(screen.getByText(/R\$\s*50,00/)).not.toHaveClass("line-through");
        expect(screen.queryByText(/-\d+%/)).not.toBeInTheDocument();
    });
});
