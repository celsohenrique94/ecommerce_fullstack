import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    buscarProdutosEmDestaque: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/dados/produto", () => ({
    buscarProdutosEmDestaque: mocks.buscarProdutosEmDestaque,
}));

vi.mock("@/app/(loja)/produto/_components/CardProduto", () => ({
    CardProduto: ({ produto }: { produto: { nome: string } }) => (
        <div data-testid="card-destaque">{produto.nome}</div>
    ),
}));

import { ProdutosDestaque } from "../ProdutosDestaque";

describe("ProdutosDestaque", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("não renderiza a seção quando não há produtos disponíveis", async () => {
        mocks.buscarProdutosEmDestaque.mockResolvedValue([]);

        const elemento = await ProdutosDestaque();

        expect(elemento).toBeNull();
    });

    it("exibe o título e os cards dos produtos em destaque", async () => {
        mocks.buscarProdutosEmDestaque.mockResolvedValue([
            { id: 1, nome: "Aquário 40L", desconto_percentual: 19, estoque: 3 },
            { id: 2, nome: "Ração Premium", desconto_percentual: 0, estoque: 20 },
        ]);

        render(await ProdutosDestaque());

        expect(
            screen.getByRole("heading", { name: "Produtos em destaque" })
        ).toBeInTheDocument();
        expect(screen.getAllByTestId("card-destaque")).toHaveLength(2);
        expect(screen.getByText("Aquário 40L")).toBeInTheDocument();
        expect(screen.getByText("Ração Premium")).toBeInTheDocument();
    });

    it("exibe aviso de erro sem derrubar a página quando o banco falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.buscarProdutosEmDestaque.mockRejectedValue(new Error("db offline"));

        render(await ProdutosDestaque());

        expect(
            screen.getByText("Não foi possível carregar os produtos em destaque agora.")
        ).toBeInTheDocument();
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
