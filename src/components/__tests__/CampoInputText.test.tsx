import { cleanup, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CampoInputText } from "../CampoInputText";

const classes = {
    campo: "campo",
    rotulo: "rotulo",
    entrada: "entrada",
    mensagemErro: "erro",
};

describe("CampoInputText", () => {
    afterEach(() => {
        cleanup();
    });
    it("renderiza textarea com atributos e valor", () => {
        render(
            <CampoInputText
                infoInput={{ label: "Descricao", id: "descricao", rows: 5, maxLength: 100, placeholder: "Digite" }}
                classes={classes}
                value="texto"
                onChange={() => {}}
            />,
        );

        const textarea = screen.getByLabelText("Descricao");
        expect(textarea.tagName).toBe("TEXTAREA");
        expect(textarea).toHaveValue("texto");
        expect(textarea).toHaveAttribute("rows", "5");
        expect(textarea).toHaveAttribute("maxlength", "100");
        expect(textarea).toHaveAttribute("placeholder", "Digite");
        expect(textarea).toBeRequired();
    });

    it("dispara onChange e respeita somenteLeitura/obrigatorio", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <CampoInputText
                infoInput={{ label: "Obs", id: "obs", obrigatorio: false, somenteLeitura: true }}
                classes={classes}
                value=""
                onChange={onChange}
            />,
        );

        const textarea = screen.getByLabelText("Obs");
        expect(textarea).not.toBeRequired();
        expect(textarea).toHaveAttribute("readonly");

        await user.type(textarea, "x");
        expect(onChange).not.toHaveBeenCalled();
    });
});
