import { create } from "zustand";

export type MensagemDaConversa = {
    role: "user" | "assistant";
    content: string;
    assinatura?: string;
};

type EstadoDaConversa = {
    mensagens: MensagemDaConversa[];
    chatEstaAberto: boolean;
    adicionarMensagem: (mensagem: MensagemDaConversa) => void;
    alternarChat: () => void;
};

export const MENSAGEM_DE_BOAS_VINDAS: MensagemDaConversa = {
    role: "assistant",
    content: "Oi! Sou o assistente da loja. Posso te ajudar a encontrar produtos para o seu pet 🐾",
};

export const usarConversaDoAssistente = create<EstadoDaConversa>()((set) => ({
    mensagens: [MENSAGEM_DE_BOAS_VINDAS],
    chatEstaAberto: false,

    adicionarMensagem: (mensagem) =>
        set((estadoAtual) => ({
            mensagens: [...estadoAtual.mensagens, mensagem],
        })),

    alternarChat: () =>
        set((estadoAtual) => ({
            chatEstaAberto: !estadoAtual.chatEstaAberto,
        })),
}));
