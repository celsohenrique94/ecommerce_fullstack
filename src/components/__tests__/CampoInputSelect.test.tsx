import { cleanup, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CampoInputSelect } from "../CampoInputSelect";

const classes = {
    campo: "campo",
    rotulo: "rotulo",
    entrada: "entrada",
    mensagemErro: "erro",
};

describe("CampoInputSelect", () => {
    afterEach(() => {
        cleanup();
    });
    it("renderiza opcoes e placeholder", () => {
        render(
            <CampoInputSelect
                infoInput={{
                    label: "Categoria",
                    id: "categoria",
                    opcoes: [
                        { valor: 1, texto: "Racoes" },
                        { valor: 2, texto: "Brinquedos" },
                    ],
                }}
                classes={classes}
                value=""
                onChange={() => {}}
            />,
        );

        const select = screen.getByLabelText("Categoria");
        expect(select.tagName).toBe("SELECT");
        expect(screen.getByRole("option", { name: "Selecione uma opção..." })).toBeDisabled();
        expect(screen.getByRole("option", { name: "Racoes" })).toHaveValue("1");
        expect(screen.getByRole("option", { name: "Brinquedos" })).toHaveValue("2");
    });

    it("dispara onChange ao selecionar opcao", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <CampoInputSelect
                infoInput={{
                    label: "Categoria",
                    id: "categoria",
                    opcoes: [{ valor: 10, texto: "Racoes" }],
                }}
                classes={classes}
                value=""
                onChange={onChange}
            />,
        );

        await user.selectOptions(screen.getByLabelText("Categoria"), "10");
        expect(onChange).toHaveBeenCalledWith("10");
    });

    it("mostra erro com role alert", () => {
        render(
            <CampoInputSelect
                infoInput={{ label: "Categoria", id: "categoria", opcoes: [] }}
                classes={classes}
                value=""
                onChange={() => {}}
                msgErro="Selecione uma categoria"
            />,
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Selecione uma categoria");
    });
});
