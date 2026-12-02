import { describe, expect, it } from "vitest";

import { exibirMensagemErro } from "../mensagem-erro";

const MENSAGEM_PADRAO = "Algo deu errado. Tente novamente.";

describe("exibirMensagemErro", () => {
    it("retorna a mensagem padrão quando nenhum tipo é informado", () => {
        expect(exibirMensagemErro()).toBe(MENSAGEM_PADRAO);
    });

    it("retorna a mensagem padrão para um tipo desconhecido", () => {
        expect(exibirMensagemErro("erro_inexistente")).toBe(MENSAGEM_PADRAO);
    });

    it("traduz os erros de login sem revelar se o e-mail existe", () => {
        expect(exibirMensagemErro("form_identifier_not_found")).toBe(
            "E-mail ou senha incorretos."
        );
        expect(exibirMensagemErro("form_password_incorrect")).toBe(
            "E-mail ou senha incorretos."
        );
    });

    it("traduz os erros de cadastro conhecidos", () => {
        expect(exibirMensagemErro("senhas_diferentes")).toBe("As senhas não coincidem.");
        expect(exibirMensagemErro("form_identifier_exists")).toBe(
            "Não foi possível criar a conta com esse e-mail."
        );
    });

    it("traduz os erros de verificação conhecidos", () => {
        expect(exibirMensagemErro("form_code_incorrect")).toBe("Código incorreto.");
        expect(exibirMensagemErro("verification_expired")).toBe(
            "O código expirou. Solicite um novo."
        );
    });
});
