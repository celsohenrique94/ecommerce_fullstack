import { beforeEach, describe, expect, it } from "vitest";

import {
    assinarMensagemDoAssistente,
    assinaturaDaMensagemEhValida,
} from "../assinatura-de-mensagem";

describe("assinatura das mensagens do assistente", () => {
    beforeEach(() => {
        process.env.GROQ_API_KEY = "chave-de-teste";
    });

    it("valida a assinatura gerada pelo servidor", () => {
        const conteudo = "Olá! Como posso ajudar?";
        const assinatura = assinarMensagemDoAssistente(conteudo);

        expect(assinaturaDaMensagemEhValida(conteudo, assinatura)).toBe(true);
    });

    it("rejeita a assinatura quando o conteúdo muda", () => {
        const assinatura = assinarMensagemDoAssistente("conteúdo original");

        expect(assinaturaDaMensagemEhValida("conteúdo alterado", assinatura)).toBe(false);
    });

    it("rejeita assinatura ausente ou com formato inválido", () => {
        expect(assinaturaDaMensagemEhValida("texto", undefined)).toBe(false);
        expect(assinaturaDaMensagemEhValida("texto", "nao-e-hex")).toBe(false);
    });
});
