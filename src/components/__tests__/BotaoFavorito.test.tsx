import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    alternarFavorito: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/lib/acoes/favoritos", () => ({
    alternarFavorito: mocks.alternarFavorito,
}));

import { usarFavoritos } from "@/lib/favoritos/favoritos";

import { BotaoFavorito } from "../BotaoFavorito";

describe("BotaoFavorito", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        usarFavoritos.getState().limpar();
    });

    afterEach(() => {
        cleanup();
    });

    it("redireciona para /login quando visitante deslogado clica no coração", () => {
        usarFavoritos.getState().definirSessao(null, true);

        render(<BotaoFavorito produtoId={10} nomeProduto="Ração Premium" />);

        fireEvent.click(
            screen.getByRole("button", { name: "Adicionar Ração Premium aos favoritos" })
        );

        expect(mocks.push).toHaveBeenCalledWith("/login");
        expect(mocks.alternarFavorito).not.toHaveBeenCalled();
    });

    it("adiciona aos favoritos com atualização otimista e dispara callback quando logado", async () => {
        usarFavoritos.getState().definirSessao("user_1", true);
        mocks.alternarFavorito.mockResolvedValue({ sucesso: true, favoritado: true });
        const aoAlterar = vi.fn();

        render(
            <BotaoFavorito
                produtoId={10}
                nomeProduto="Ração Premium"
                aoAlterar={aoAlterar}
            />
        );

        const botao = screen.getByRole("button", {
            name: "Adicionar Ração Premium aos favoritos",
        });
        expect(botao).toHaveAttribute("aria-pressed", "false");

        fireEvent.click(botao);

        await waitFor(() => {
            expect(mocks.alternarFavorito).toHaveBeenCalledWith(10);
            expect(aoAlterar).toHaveBeenCalledWith(true);
        });

        expect(
            screen.getByRole("button", { name: "Remover Ração Premium dos favoritos" })
        ).toHaveAttribute("aria-pressed", "true");
    });

    it("reverte o estado visual quando a ação no servidor falha", async () => {
        usarFavoritos.getState().definirSessao("user_1", true);
        mocks.alternarFavorito.mockResolvedValue({ sucesso: false, erro: "ERRO_INTERNO" });

        render(<BotaoFavorito produtoId={10} nomeProduto="Ração Premium" />);

        fireEvent.click(
            screen.getByRole("button", { name: "Adicionar Ração Premium aos favoritos" })
        );

        await waitFor(() => {
            expect(mocks.alternarFavorito).toHaveBeenCalledWith(10);
        });

        expect(
            screen.getByRole("button", { name: "Adicionar Ração Premium aos favoritos" })
        ).toHaveAttribute("aria-pressed", "false");
        expect(mocks.push).not.toHaveBeenCalled();
    });
});
