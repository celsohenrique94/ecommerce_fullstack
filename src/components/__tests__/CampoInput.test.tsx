import { cleanup, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CampoInput } from "../CampoInput";

const classes = {
    campo: "campo",
    rotulo: "rotulo",
    entrada: "entrada",
    mensagemErro: "erro",
};

describe("CampoInput", () => {
    afterEach(() => {
        cleanup();
    });
    it("renderiza label, valor e associa ao input", () => {
        render(
            <CampoInput
                infoInput={{ label: "Nome", id: "nome", type: "text" }}
                classes={classes}
                value="Celso"
                onChange={() => {}}
            />,
        );

        const input = screen.getByLabelText("Nome");
        expect(input).toHaveValue("Celso");
        expect(input).toHaveAttribute("id", "nome");
        expect(input).toHaveAttribute("name", "nome");
        expect(input).toBeRequired();
        expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("dispara onChange com o valor digitado", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <CampoInput
                infoInput={{ label: "Email", id: "email", type: "email", autoComplete: "email" }}
                classes={classes}
                value=""
                onChange={onChange}
            />,
        );

        await user.type(screen.getByLabelText("Email"), "a@b.com");
        expect(onChange).toHaveBeenCalled();
        expect(onChange.mock.calls.flat().join("")).toContain("a@b.com");
        expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "email");
    });

    it("mostra mensagem de erro com role alert", () => {
        render(
            <CampoInput
                infoInput={{ label: "Nome", id: "nome", type: "text", obrigatorio: false }}
                classes={classes}
                value=""
                onChange={() => {}}
                msgErro="Informe o nome"
            />,
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Informe o nome");
        expect(screen.getByLabelText("Nome")).not.toBeRequired();
    });
});
