import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    buscarProdutosPorId: vi.fn(),
    consultarFretePorCep: vi.fn(),
    validarCupomParaCarrinho: vi.fn(),
    refresh: vi.fn(),
    removerItemCarrinho: vi.fn(),
    estadoCarrinho: {
        itens: [] as { id: number; quantidade: number }[],
        removerItemCarrinho: (id: number) => {
            mocks.removerItemCarrinho(id);
        },
    },
}));

vi.mock("@/lib/acoes/produtos", () => ({
    buscarProdutosPorId: mocks.buscarProdutosPorId,
}));

vi.mock("@/lib/acoes/frete", () => ({
    consultarFretePorCep: mocks.consultarFretePorCep,
}));

vi.mock("@/lib/acoes/cupom", () => ({
    validarCupomParaCarrinho: mocks.validarCupomParaCarrinho,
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
    desconto_percentual: 0,
    estoque: 3,
};

describe("CarrinhoCliente", () => {
    beforeEach(() => {
        mocks.buscarProdutosPorId.mockReset();
        mocks.consultarFretePorCep.mockReset();
        mocks.validarCupomParaCarrinho.mockReset();
        mocks.refresh.mockReset();
        mocks.removerItemCarrinho.mockReset();
        mocks.estadoCarrinho.itens = [{ id: 1, quantidade: 1 }];
    });

    afterEach(() => {
        cleanup();
    });

    it("mostra um aviso e mantém os itens quando não consegue carregar os produtos", async () => {
        mocks.buscarProdutosPorId.mockRejectedValue(new Error("banco indisponível"));

        render(<CarrinhoCliente />);

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível carregar os produtos do carrinho."
        );
        expect(mocks.removerItemCarrinho).not.toHaveBeenCalled();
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

    it("usa o preço com desconto no item e no resumo do carrinho", async () => {
        mocks.estadoCarrinho.itens = [{ id: 1, quantidade: 2 }];
        mocks.buscarProdutosPorId.mockResolvedValue([
            { ...produtoDoCarrinho, desconto_percentual: 20 },
        ]);

        render(<CarrinhoCliente />);

        expect(await screen.findByText(/R\$\s*39,99\/un/)).toBeInTheDocument();
        expect(screen.getAllByText(/R\$\s*79,98/)).toHaveLength(3);
    });

    it("remove do carrinho os produtos inativos ou removidos do banco", async () => {
        mocks.estadoCarrinho.itens = [
            { id: 1, quantidade: 1 },
            { id: 99, quantidade: 2 },
        ];
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);

        render(<CarrinhoCliente />);

        expect(await screen.findByText("Ração Premium")).toBeInTheDocument();
        expect(mocks.removerItemCarrinho).toHaveBeenCalledWith(99);
        expect(mocks.removerItemCarrinho).toHaveBeenCalledTimes(1);
    });

    it("calcula o frete por CEP, soma no total e libera o checkout", async () => {
        const usuario = userEvent.setup();
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);
        mocks.consultarFretePorCep.mockResolvedValue({
            sucesso: true,
            dados: {
                cep: "83005000",
                cidade: "São José dos Pinhais",
                uf: "PR",
                regiao: "Sul",
                prazoTexto: "2 a 3 dias úteis",
                freteBaseCentavos: 1000,
            },
        });

        render(<CarrinhoCliente />);

        expect(await screen.findByText("Ração Premium")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /Informe o CEP para finalizar/i })
        ).toBeDisabled();

        await usuario.type(screen.getByLabelText("Calcular frete"), "83005000");
        await usuario.click(screen.getByRole("button", { name: "Calcular" }));

        expect(
            await screen.findByText("São José dos Pinhais - PR (Sul)")
        ).toBeInTheDocument();
        expect(screen.getByText("Prazo estimado: 2 a 3 dias úteis")).toBeInTheDocument();
        expect(screen.getByText(/R\$\s*10,00/)).toBeInTheDocument();
        expect(screen.getByText(/R\$\s*60,00/)).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /Finalizar Pedido/i })
        ).toBeEnabled();
    });

    it("exibe frete grátis quando o subtotal atinge R$ 200,00", async () => {
        const usuario = userEvent.setup();
        mocks.estadoCarrinho.itens = [{ id: 1, quantidade: 4 }];
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);
        mocks.consultarFretePorCep.mockResolvedValue({
            sucesso: true,
            dados: {
                cep: "69005010",
                cidade: "Manaus",
                uf: "AM",
                regiao: "Norte",
                prazoTexto: "7 a 10 dias úteis",
                freteBaseCentavos: 3000,
            },
        });

        render(<CarrinhoCliente />);

        expect(await screen.findByText("Você ganhou frete grátis neste pedido!")).toBeInTheDocument();

        await usuario.type(screen.getByLabelText("Calcular frete"), "69005010");
        await usuario.click(screen.getByRole("button", { name: "Calcular" }));

        expect(await screen.findByText("Grátis")).toBeInTheDocument();
        expect(screen.getAllByText(/R\$\s*200,00/)).toHaveLength(3);
    });

    it("zera o frete e o total exibidos quando o carrinho fica vazio após calcular CEP", async () => {
        const usuario = userEvent.setup();
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);
        mocks.consultarFretePorCep.mockResolvedValue({
            sucesso: true,
            dados: {
                cep: "83005000",
                cidade: "São José dos Pinhais",
                uf: "PR",
                regiao: "Sul",
                prazoTexto: "2 a 3 dias úteis",
                freteBaseCentavos: 1000,
            },
        });

        const { rerender } = render(<CarrinhoCliente />);

        expect(await screen.findByText("Ração Premium")).toBeInTheDocument();
        await usuario.type(screen.getByLabelText("Calcular frete"), "83005000");
        await usuario.click(screen.getByRole("button", { name: "Calcular" }));
        expect(await screen.findByText(/R\$\s*60,00/)).toBeInTheDocument();

        mocks.estadoCarrinho.itens = [];
        rerender(<CarrinhoCliente />);

        expect(await screen.findByText("Seu carrinho está vazio")).toBeInTheDocument();
        expect(screen.queryByText(/R\$\s*10,00/)).not.toBeInTheDocument();
        expect(screen.queryByText(/R\$\s*60,00/)).not.toBeInTheDocument();
        expect(screen.getAllByText(/R\$\s*0,00/)).toHaveLength(2);
    });

    it("aplica cupom no carrinho e recalcula frete grátis sobre o subtotal após cupom", async () => {
        const usuario = userEvent.setup();
        // 4 x R$ 50,00 = R$ 200,00 (frete grátis). Com cupom 10% -> R$ 180,00 -> perde frete grátis (+ R$ 10,00 = R$ 190,00)
        mocks.estadoCarrinho.itens = [{ id: 1, quantidade: 4 }];
        mocks.buscarProdutosPorId.mockResolvedValue([produtoDoCarrinho]);
        mocks.consultarFretePorCep.mockResolvedValue({
            sucesso: true,
            dados: {
                cep: "83005000",
                cidade: "São José dos Pinhais",
                uf: "PR",
                regiao: "Sul",
                prazoTexto: "2 a 3 dias úteis",
                freteBaseCentavos: 1000,
            },
        });
        mocks.validarCupomParaCarrinho.mockResolvedValue({
            sucesso: true,
            dados: {
                id: 5,
                codigo: "PET10",
                descontoPercentual: 10,
                valorMinimoCentavos: 0,
            },
        });

        render(<CarrinhoCliente />);

        expect(await screen.findByText("Você ganhou frete grátis neste pedido!")).toBeInTheDocument();

        await usuario.type(screen.getByLabelText("Calcular frete"), "83005000");
        await usuario.click(screen.getByRole("button", { name: "Calcular" }));
        expect(await screen.findByText("Grátis")).toBeInTheDocument();

        await usuario.type(screen.getByLabelText("Cupom de desconto"), "pet10");
        await usuario.click(screen.getByRole("button", { name: "Aplicar" }));

        expect(await screen.findByText("Cupom (PET10)")).toBeInTheDocument();
        expect(screen.getByText(/-R\$\s*20,00/)).toBeInTheDocument();
        expect(screen.getByText(/Faltam R\$\s*20,00 para frete grátis/)).toBeInTheDocument();
        expect(screen.getByText(/R\$\s*10,00/)).toBeInTheDocument();
        expect(screen.getByText(/R\$\s*190,00/)).toBeInTheDocument();

        await usuario.click(screen.getByRole("button", { name: "Remover" }));
        expect(screen.queryByText("Cupom (PET10)")).not.toBeInTheDocument();
        expect(screen.getByText("Grátis")).toBeInTheDocument();
    });
});
