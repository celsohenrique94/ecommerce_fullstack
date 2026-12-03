import { describe, expect, it } from "vitest";

import { dividirMensagemEmTrechosFormatados } from "../formatacao-de-mensagem";

describe("formatação das mensagens do assistente", () => {
    it("separa negrito e itálico em trechos próprios", () => {
        expect(
            dividirMensagemEmTrechosFormatados("Olá **Ração** e *promoção* hoje")
        ).toEqual([
            { tipo: "texto", conteudo: "Olá " },
            { tipo: "negrito", conteudo: "Ração" },
            { tipo: "texto", conteudo: " e " },
            { tipo: "italico", conteudo: "promoção" },
            { tipo: "texto", conteudo: " hoje" },
        ]);
    });

    it("mantém texto sem marcadores intacto", () => {
        expect(dividirMensagemEmTrechosFormatados("Texto simples")).toEqual([
            { tipo: "texto", conteudo: "Texto simples" },
        ]);
    });

    it("não interpreta um asterisco solto", () => {
        expect(dividirMensagemEmTrechosFormatados("2 * 3 = 6")).toEqual([
            { tipo: "texto", conteudo: "2 * 3 = 6" },
        ]);
    });
});
