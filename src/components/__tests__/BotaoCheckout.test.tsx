import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const criarPedidoMock = vi.fn();
const limparCarrinhoMock = vi.fn();
const estadoCarrinho = { itens: [] as { id: number; quantidade: number }[] };

vi.mock("@/lib/acoes/pedidos", () => ({
    criarPedido: (...args: unknown[]) => criarPedidoMock(...args),
}));

vi.mock("@/lib/carrinho/carrinho", () => {
    const usarCarrinho = (selector: (estado: typeof estadoCarrinho) => unknown) => selector(estadoCarrinho);
    usarCarrinho.getState = () => estadoCarrinho;
    usarCarrinho.setState = (...args: unknown[]) => limparCarrinhoMock(...args);
    return { usarCarrinho };
});

import { BotaoCheckout } from "../BotaoCheckout";

const localizacaoOriginal = window.location;

describe("BotaoCheckout", () => {
    beforeEach(() => {
        criarPedidoMock.mockReset();
        limparCarrinhoMock.mockReset();
        estadoCarrinho.itens = [];

        Object.defineProperty(window, "location", {
            configurable: true,
            value: { href: "" },
        });
    });

    afterEach(() => {
        cleanup();
        Object.defineProperty(window, "location", {
            configurable: true,
            value: localizacaoOriginal,
        });
    });

    it("fica desabilitado quando nao ha itens", () => {
        render(<BotaoCheckout />);

        expect(screen.getByRole("button", { name: /Carrinho vazio/i })).toBeDisabled();
    });

    it("mostra texto de compra direta indisponivel quando itens vazios", () => {
        render(<BotaoCheckout itens={[]} textoPadrao="Comprar agora" />);

        expect(screen.getByRole("button", { name: /Indisponível/i })).toBeDisabled();
    });

    it("fica desabilitado quando falta informar o CEP", () => {
        estadoCarrinho.itens = [{ id: 5, quantidade: 1 }];
        render(<BotaoCheckout />);

        expect(
            screen.getByRole("button", { name: /Informe o CEP para finalizar/i })
        ).toBeDisabled();
    });

    it("envia itens da compra direta, redireciona e preserva o carrinho", async () => {
        const user = userEvent.setup();
        estadoCarrinho.itens = [{ id: 5, quantidade: 1 }];
        criarPedidoMock.mockResolvedValue({ url: "https://stripe.test/checkout" });

        render(
            <BotaoCheckout
                itens={[{ id: 1, quantidade: 2 }]}
                cep="83005000"
                textoPadrao="Comprar agora"
            />
        );

        await user.click(screen.getByRole("button", { name: /Comprar agora/i }));

        await waitFor(() => {
            expect(criarPedidoMock).toHaveBeenCalledWith(
                [{ id: 1, quantidade: 2 }],
                "83005000"
            );
            expect(window.location.href).toBe("https://stripe.test/checkout");
        });
        expect(limparCarrinhoMock).not.toHaveBeenCalled();
    });

    it("limpa o carrinho quando o checkout do carrinho e iniciado", async () => {
        const user = userEvent.setup();
        estadoCarrinho.itens = [
            { id: 5, quantidade: 1 },
            { id: 6, quantidade: 2 },
        ];
        criarPedidoMock.mockResolvedValue({ url: "https://stripe.test/checkout" });

        render(<BotaoCheckout cep="83005000" />);

        await user.click(screen.getByRole("button", { name: /Finalizar Pedido/i }));

        await waitFor(() => {
            expect(criarPedidoMock).toHaveBeenCalledWith(
                estadoCarrinho.itens,
                "83005000"
            );
            expect(window.location.href).toBe("https://stripe.test/checkout");
        });
        expect(limparCarrinhoMock).toHaveBeenCalledWith({ itens: [] });
    });

    it("mostra erro retornado pela action e preserva o carrinho", async () => {
        const user = userEvent.setup();
        estadoCarrinho.itens = [{ id: 5, quantidade: 1 }];
        criarPedidoMock.mockResolvedValue({ erro: "ESTOQUE", produto: "Racao" });

        render(<BotaoCheckout cep="83005000" />);

        await user.click(screen.getByRole("button", { name: /Finalizar Pedido/i }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Estoque insuficiente: Racao. Ajuste a quantidade ou remova o item.");
        expect(screen.getByRole("button", { name: /Finalizar Pedido/i })).not.toBeDisabled();
        expect(limparCarrinhoMock).not.toHaveBeenCalled();
    });

    it("limpa o alerta de erro anterior quando o CEP muda", async () => {
        const user = userEvent.setup();
        estadoCarrinho.itens = [{ id: 5, quantidade: 1 }];
        criarPedidoMock.mockResolvedValue({ erro: "CEP_NAO_ENCONTRADO" });

        const { rerender } = render(<BotaoCheckout cep="83005000" />);

        await user.click(screen.getByRole("button", { name: /Finalizar Pedido/i }));
        expect(await screen.findByRole("alert")).toHaveTextContent(
            "CEP não encontrado. Verifique os números digitados."
        );

        rerender(<BotaoCheckout cep="01001000" />);
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("envia o código do cupom para criarPedido quando informado", async () => {
        const user = userEvent.setup();
        estadoCarrinho.itens = [{ id: 5, quantidade: 1 }];
        criarPedidoMock.mockResolvedValue({ url: "https://stripe.test/checkout" });

        render(<BotaoCheckout cep="83005000" codigoCupom="PET10" />);

        await user.click(screen.getByRole("button", { name: /Finalizar Pedido/i }));

        await waitFor(() => {
            expect(criarPedidoMock).toHaveBeenCalledWith(
                estadoCarrinho.itens,
                "83005000",
                "PET10"
            );
        });
    });
});
