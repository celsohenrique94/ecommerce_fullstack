import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    buscarProdutosPorId: vi.fn(),
    refresh: vi.fn(),
    estadoCarrinho: { itens: [] as { id: number; quantidade: number }[] },
}));

vi.mock("@/lib/acoes/produtos", () => ({
    buscarProdutosPorId: mocks.buscarProdutosPorId,
}));

vi.mock("@/lib/acoes/pedidos", () => ({
    criarPedido: vi.fn(),
}));

vi.mock("@/lib/carrinho/carrinho", () => {
    const usarCarrinho = (seletor: (estado: typeof mocks.estadoCarrinho) => unknown) =>
        seletor(mocks.estadoCarrinho);
    usarCarrinho.getState = () => mocks.estadoCarrinho;
    return { usarCarrinho };
});

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mocks.refresh }),
}));

import { CarrinhoCliente } from "../CarrinhoCliente";

const produtoDoCarrinho = {
    id: 1,
    nome: "Ração Premium",
    preco_centavos: 5000,
    estoque: 3,
};

describe("CarrinhoCliente", () => {
    beforeEach(() => {
        mocks.buscarProdutosPorId.mockReset();
        mocks.refresh.mockReset();
        mocks.estadoCarrinho.itens = [{ id: 1, quantidade: 1 }];
    });

    afterEach(() => {
        cleanup();
    });

    it("mostra um aviso quando não consegue carregar os produtos", async () => {
        mocks.buscarProdutosPorId.mockRejectedValue(new Error("banco indisponível"));

        render(<CarrinhoCliente />);

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível carregar os produtos do carrinho."
        );
    });

    it("recarrega os produtos quando o cliente tenta novamente", async () => {
        const usuario = userEvent.setup();
        mocks.buscarProdutosPorId
            .mockRejectedValueOnce(new Error("banco indisponível"))
            .mockResolvedValueOnce([produtoDoCarrinho]);

        render(<CarrinhoCliente />);

        await usuario.click(
            await screen.findByRole("button", { name: "Tentar novamente" })
        );

        expect(await screen.findByText("Ração Premium")).toBeInTheDocument();
        expect(mocks.buscarProdutosPorId).toHaveBeenCalledTimes(2);
    });

    it("lista os produtos quando o carregamento funciona", async () => {
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);

        render(<CarrinhoCliente />);

        expect(await screen.findByText("Ração Premium")).toBeInTheDocument();
        expect(screen.getByText("Meu carrinho")).toBeInTheDocument();
    });
});
