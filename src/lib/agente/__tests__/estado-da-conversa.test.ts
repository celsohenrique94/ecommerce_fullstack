import { beforeEach, describe, expect, it } from "vitest";

import {
    MENSAGEM_DE_BOAS_VINDAS,
    usarConversaDoAssistente,
} from "../estado-da-conversa";

describe("estado da conversa do assistente", () => {
    beforeEach(() => {
        usarConversaDoAssistente.setState({
            mensagens: [MENSAGEM_DE_BOAS_VINDAS],
            chatEstaAberto: false,
        });
    });

    it("começa com a mensagem de boas-vindas", () => {
        expect(usarConversaDoAssistente.getState().mensagens).toEqual([
            MENSAGEM_DE_BOAS_VINDAS,
        ]);
    });

    it("adiciona as mensagens na ordem em que chegam", () => {
        usarConversaDoAssistente
            .getState()
            .adicionarMensagem({ role: "user", content: "oi" });
        usarConversaDoAssistente
            .getState()
            .adicionarMensagem({ role: "assistant", content: "olá", assinatura: "abc" });

        expect(usarConversaDoAssistente.getState().mensagens).toHaveLength(3);
    });

    it("alterna a abertura do chat", () => {
        usarConversaDoAssistente.getState().alternarChat();
        expect(usarConversaDoAssistente.getState().chatEstaAberto).toBe(true);

        usarConversaDoAssistente.getState().alternarChat();
        expect(usarConversaDoAssistente.getState().chatEstaAberto).toBe(false);
    });
});
