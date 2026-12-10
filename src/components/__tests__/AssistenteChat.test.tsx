import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { usarConversaDoAssistente } from "@/lib/agente/estado-da-conversa";

import { AssistenteChat } from "../AssistenteChat";

describe("AssistenteChat", () => {
    beforeEach(() => {
        usarConversaDoAssistente.setState({
            chatEstaAberto: false,
            mensagens: [],
        });
    });

    afterEach(() => {
        cleanup();
    });

    it("exibe o balão de chamada quando fechado e permite dispensar ou abrir o chat", () => {
        render(<AssistenteChat />);

        expect(screen.getByText("Precisa de ajuda?")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Abrir chat" })).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: "Dispensar aviso do assistente" })
        );
        expect(screen.queryByText("Precisa de ajuda?")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Abrir chat" }));
        expect(screen.getByText("Assistente da loja")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fechar chat" })).toBeInTheDocument();
    });
});
