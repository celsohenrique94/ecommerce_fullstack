import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Botao } from "../Botao";

describe("Botao", () => {
    afterEach(() => {
        cleanup();
    });

    it("renderiza como button type=button com conteudo e classe", () => {
        render(<Botao className="primario" onClick={() => {}} conteudo="Salvar" />);

        const button = screen.getByRole("button", { name: "Salvar" });
        expect(button).toHaveAttribute("type", "button");
        expect(button).toHaveClass("primario");
        expect(button).not.toBeDisabled();
    });

    it("usa aria-label quando informado e dispara onClick", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(<Botao className="acao" label="Remover item" onClick={onClick} conteudo="X" />);

        await user.click(screen.getByRole("button", { name: "Remover item" }));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("respeita disabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(<Botao className="acao" onClick={onClick} disabled conteudo="Enviar" />);

        const button = screen.getByRole("button", { name: "Enviar" });
        expect(button).toBeDisabled();
        await user.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });
});
