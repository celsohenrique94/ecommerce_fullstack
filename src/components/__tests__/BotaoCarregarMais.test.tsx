import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BotaoCarregarMais } from "../BotaoCarregarMais";

describe("BotaoCarregarMais", () => {
    afterEach(() => {
        cleanup();
    });

    it("não renderiza nada quando todos os itens já estão visíveis", () => {
        const { container } = render(
            <BotaoCarregarMais
                exibidos={10}
                total={10}
                rotuloSingular="pedido"
                rotuloPlural="pedidos"
                aoCarregarMais={vi.fn()}
            />
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("exibe contagem e chama callback ao clicar em Carregar mais", () => {
        const aoCarregarMais = vi.fn();

        render(
            <BotaoCarregarMais
                exibidos={12}
                total={25}
                rotuloSingular="produto"
                rotuloPlural="produtos"
                aoCarregarMais={aoCarregarMais}
            />
        );

        expect(screen.getByText("Mostrando 12 de 25 produtos")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
        expect(aoCarregarMais).toHaveBeenCalledTimes(1);
    });
});
