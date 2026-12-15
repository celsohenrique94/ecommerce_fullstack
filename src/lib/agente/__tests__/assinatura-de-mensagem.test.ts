import { beforeEach, describe, expect, it } from "vitest";

import {
    assinarMensagemDoAssistente,
    assinaturaDaMensagemValida,
} from "../assinatura-de-mensagem";

describe("assinatura das mensagens do assistente", () => {
    beforeEach(() => {
        process.env.GROQ_API_KEY = "chave-de-teste";
    });

    it("valida a assinatura gerada pelo servidor", () => {
        const conteudo = "Olá! Como posso ajudar?";
        const assinatura = assinarMensagemDoAssistente(conteudo);

        expect(assinaturaDaMensagemValida(conteudo, assinatura)).toBe(true);
    });

    it("rejeita a assinatura quando o conteúdo muda", () => {
        const assinatura = assinarMensagemDoAssistente("conteúdo original");

        expect(assinaturaDaMensagemValida("conteúdo alterado", assinatura)).toBe(false);
    });

    it("rejeita assinatura ausente ou com formato inválido", () => {
        expect(assinaturaDaMensagemValida("texto", undefined)).toBe(false);
        expect(assinaturaDaMensagemValida("texto", "nao-e-hex")).toBe(false);
    });
});
