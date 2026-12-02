import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BotaoSubmit } from "../BotaoSubmit";

describe("BotaoSubmit", () => {
    afterEach(() => {
        cleanup();
    });

    it("renderiza submit com aria-label, classe e conteudo", () => {
        render(<BotaoSubmit className="enviar" label="Enviar formulario" conteudo="Cadastrar" />);

        const button = screen.getByRole("button", { name: "Enviar formulario" });
        expect(button).toHaveAttribute("type", "submit");
        expect(button).toHaveClass("enviar");
        expect(button).toHaveTextContent("Cadastrar");
        expect(button).not.toBeDisabled();
    });

    it("respeita disabled", () => {
        render(<BotaoSubmit className="enviar" label="Enviar" disabled conteudo="Salvando..." />);

        expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    });
});
