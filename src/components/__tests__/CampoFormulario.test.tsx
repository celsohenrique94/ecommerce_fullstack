import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EstruturaCampo } from "../CampoFormulario";

const classes = {
    campo: "campo",
    rotulo: "rotulo",
    entrada: "entrada",
    mensagemErro: "erro",
};

describe("EstruturaCampo", () => {
    afterEach(() => {
        cleanup();
    });

    it("associa o rótulo ao campo pelo id", () => {
        render(
            <EstruturaCampo id="nome" label="Nome" classes={classes}>
                <input id="nome" />
            </EstruturaCampo>,
        );

        expect(screen.getByLabelText("Nome")).toHaveAttribute("id", "nome");
    });

    it("exibe a mensagem de erro como alerta", () => {
        render(
            <EstruturaCampo id="nome" label="Nome" classes={classes} msgErro="Campo obrigatório">
                <input id="nome" />
            </EstruturaCampo>,
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Campo obrigatório");
    });

    it("não renderiza alerta quando não há mensagem de erro", () => {
        render(
            <EstruturaCampo id="nome" label="Nome" classes={classes}>
                <input id="nome" />
            </EstruturaCampo>,
        );

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});
