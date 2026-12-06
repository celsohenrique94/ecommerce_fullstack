"use client";

import { useEffect, useRef, useState } from "react";

import {
    usarConversaDoAssistente,
    type MensagemDaConversa,
} from "@/lib/agente/estado-da-conversa";
import { dividirMensagemEmTrechosFormatados } from "@/lib/agente/formatacao-de-mensagem";
import { usarCarrinho } from "@/lib/carrinho/carrinho";

type AcaoParaONavegador =
    | { tipo: "adicionar_ao_carrinho"; produtoId: number; quantidade: number }
    | { tipo: "remover_do_carrinho"; produtoId: number };

const CLASSES_MENSAGEM_DO_CLIENTE =
    "self-end px-3 py-2 max-w-[85%] text-[14px] whitespace-pre-wrap text-fundo-pagina bg-item-menu rounded-lg";
const CLASSES_MENSAGEM_DO_ASSISTENTE =
    "self-start px-3 py-2 max-w-[85%] text-[14px] whitespace-pre-wrap text-item-menu bg-superficie-quente rounded-lg";

function ConteudoDaMensagem({ conteudo }: { conteudo: string }) {
    return (
        <>
            {dividirMensagemEmTrechosFormatados(conteudo).map((trecho, posicao) => {
                if (trecho.tipo === "negrito") {
                    return <strong key={posicao}>{trecho.conteudo}</strong>;
                }

                if (trecho.tipo === "italico") {
                    return <em key={posicao}>{trecho.conteudo}</em>;
                }

                return <span key={posicao}>{trecho.conteudo}</span>;
            })}
        </>
    );
}

export function AssistenteChat() {
    const mensagensDaConversa = usarConversaDoAssistente((estado) => estado.mensagens);
    const chatEstaAberto = usarConversaDoAssistente((estado) => estado.chatEstaAberto);
    const alternarChat = usarConversaDoAssistente((estado) => estado.alternarChat);
    const adicionarMensagem = usarConversaDoAssistente((estado) => estado.adicionarMensagem);

    const [textoDigitado, setTextoDigitado] = useState("");
    const [estaAguardandoResposta, setEstaAguardandoResposta] = useState(false);
    const fimDasMensagensRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fimDasMensagensRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [mensagensDaConversa, estaAguardandoResposta]);

    async function enviarMensagem() {
        const textoLimpo = textoDigitado.trim();
        if (!textoLimpo || estaAguardandoResposta) return;

        const mensagemDoCliente: MensagemDaConversa = { role: "user", content: textoLimpo };
        const conversaParaEnvio = [
            ...usarConversaDoAssistente.getState().mensagens,
            mensagemDoCliente,
        ];
        const itensDoCarrinho = usarCarrinho.getState().itens.map((itemDoCarrinho) => ({
            produtoId: itemDoCarrinho.id,
            quantidade: itemDoCarrinho.quantidade,
        }));

        adicionarMensagem(mensagemDoCliente);
        setTextoDigitado("");
        setEstaAguardandoResposta(true);

        try {
            const respostaDoServidor = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversaParaEnvio,
                    carrinho: itensDoCarrinho,
                }),
            });

            if (!respostaDoServidor.ok) throw new Error("Falha na resposta do servidor.");

            const dadosDaResposta = await respostaDoServidor.json();
            const acoesParaONavegador = (dadosDaResposta.acoes ?? []) as AcaoParaONavegador[];

            for (const acao of acoesParaONavegador) {
                if (acao.tipo === "adicionar_ao_carrinho") {
                    usarCarrinho.getState().adicionarItem(acao.produtoId, acao.quantidade);
                }

                if (acao.tipo === "remover_do_carrinho") {
                    usarCarrinho.getState().removerItemCarrinho(acao.produtoId);
                }
            }

            adicionarMensagem({
                role: "assistant",
                content: dadosDaResposta.message.content,
                assinatura: dadosDaResposta.message.assinatura,
            });
        } catch (erro) {
            console.error(erro);
            adicionarMensagem({
                role: "assistant",
                content: "Ops, tive um problema agora. Tente de novo em instantes.",
            });
        } finally {
            setEstaAguardandoResposta(false);
        }
    }

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
            {chatEstaAberto && (
                <div className="flex flex-col mb-3 w-[calc(100vw_-_2rem)] max-w-[320px] h-[480px] max-h-[calc(100dvh_-_2rem)] bg-white border border-[#eae1d6] rounded-xl shadow-[0_10px_25px_rgba(59,35,20,0.2)]">
                    <div className="px-4 py-3 font-semibold text-white bg-botao-destaque rounded-t-xl">
                        Assistente da loja
                    </div>

                    <div className="overflow-y-auto flex flex-1 flex-col gap-2 p-3">
                        {mensagensDaConversa.map((mensagem, posicao) => (
                            <div
                                key={posicao}
                                className={
                                    mensagem.role === "user"
                                        ? CLASSES_MENSAGEM_DO_CLIENTE
                                        : CLASSES_MENSAGEM_DO_ASSISTENTE
                                }
                            >
                                {mensagem.role === "assistant" ? (
                                    <ConteudoDaMensagem conteudo={mensagem.content} />
                                ) : (
                                    mensagem.content
                                )}
                            </div>
                        ))}

                        {estaAguardandoResposta && (
                            <div className="self-start px-3 py-2 text-[14px] text-texto-suave bg-superficie-quente rounded-lg">
                                Digitando...
                            </div>
                        )}
                        <div ref={fimDasMensagensRef} />
                    </div>

                    <div className="flex gap-2 p-2 border-t border-[#eae1d6]">
                        <input
                            value={textoDigitado}
                            onChange={(evento) => setTextoDigitado(evento.target.value)}
                            onKeyDown={(evento) => evento.key === "Enter" && enviarMensagem()}
                            placeholder="Digite sua mensagem..."
                            className="flex-1 min-w-0 min-h-11 px-3 py-2 text-[14px] text-item-menu border border-[#eae1d6] rounded-lg outline-none focus:border-botao-destaque"
                        />
                        <button
                            onClick={enviarMensagem}
                            disabled={estaAguardandoResposta}
                            className="px-3 py-2 min-h-11 text-[14px] text-white bg-botao-destaque border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Enviar
                        </button>
                    </div>
                </div>
            )}

            <button
                onClick={alternarChat}
                className="flex items-center justify-center w-14 h-14 text-[24px] text-white bg-acento border-none rounded-[50%] shadow-[0_4px_12px_rgba(59,35,20,0.25)] cursor-pointer [transition:background-color_0.2s] hover:bg-botao-destaque"
                aria-label="Abrir chat"
            >
                {chatEstaAberto ? "✕" : "💬"}
            </button>
        </div>
    );
}
