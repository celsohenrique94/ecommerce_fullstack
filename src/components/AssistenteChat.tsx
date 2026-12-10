"use client";

import { useEffect, useRef, useState } from "react";

import { faCommentDots, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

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
    const [balaoAjudaDispensado, setBalaoAjudaDispensado] = useState(false);
    const fimDasMensagensRef = useRef<HTMLDivElement>(null);

    const exibirBalaoAjuda = !chatEstaAberto && !balaoAjudaDispensado;

    useEffect(() => {
        fimDasMensagensRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [mensagensDaConversa, estaAguardandoResposta]);

    function aoAlternarChat() {
        setBalaoAjudaDispensado(true);
        alternarChat();
    }

    async function enviarMensagem() {
        const textoLimpo = textoDigitado.trim();
        if (!textoLimpo || estaAguardandoResposta) return;

        const mensagemDoCliente: MensagemDaConversa = { role: "user", content: textoLimpo };
        const conversaParaEnvio = [
            ...usarConversaDoAssistente.getState().mensagens,
            mensagemDoCliente,
        ];

        adicionarMensagem(mensagemDoCliente);
        setTextoDigitado("");
        setEstaAguardandoResposta(true);

        try {
            const itensDoCarrinho = usarCarrinho.getState().itens.map((item) => ({
                produtoId: item.id,
                quantidade: item.quantidade,
            }));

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
                <div className="flex flex-col mb-3 w-[calc(100vw_-_2rem)] max-w-[320px] h-[480px] max-h-[calc(100dvh_-_6.5rem)] bg-white border border-borda rounded-xl shadow-[0_10px_25px_rgba(59,35,20,0.2)]">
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

                    <div className="flex gap-2 p-2 border-t border-borda">
                        <input
                            value={textoDigitado}
                            onChange={(evento) => setTextoDigitado(evento.target.value)}
                            onKeyDown={(evento) => evento.key === "Enter" && enviarMensagem()}
                            placeholder="Digite sua mensagem..."
                            className="flex-1 min-w-0 min-h-11 px-3 py-2 text-[14px] text-item-menu border border-borda rounded-lg outline-none focus:border-botao-destaque"
                        />
                        <button
                            type="button"
                            onClick={enviarMensagem}
                            disabled={estaAguardandoResposta}
                            className="px-3 py-2 min-h-11 text-[14px] text-white bg-botao-destaque border-0 rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Enviar
                        </button>
                    </div>
                </div>
            )}

            <div className="flex items-center gap-2.5">
                {exibirBalaoAjuda && (
                    <div
                        role="status"
                        className="flex items-center gap-1.5 pl-3.5 pr-2 py-2 bg-white rounded-full shadow-[0_6px_20px_rgba(59,35,20,0.16)] [animation:flutuar-suave_2.8s_ease-in-out_infinite]"
                    >
                        <button
                            type="button"
                            onClick={aoAlternarChat}
                            className="border-0 bg-transparent p-0 text-[13px] font-semibold font-[inherit] text-item-menu cursor-pointer whitespace-nowrap hover:text-botao-destaque"
                        >
                            Precisa de ajuda?
                        </button>
                        <button
                            type="button"
                            aria-label="Dispensar aviso do assistente"
                            onClick={() => setBalaoAjudaDispensado(true)}
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full border-0 bg-superficie-quente text-texto-suave text-[11px] cursor-pointer hover:bg-navegacao hover:text-item-menu"
                        >
                            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                        </button>
                    </div>
                )}

                <div className="relative flex items-center justify-center">
                    {!chatEstaAberto && (
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full bg-acento [animation:onda-assistente_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"
                        />
                    )}
                    <button
                        type="button"
                        onClick={aoAlternarChat}
                        className="relative flex items-center justify-center w-14 h-14 text-[22px] text-white bg-botao-destaque border-0 rounded-full shadow-[0_6px_18px_rgba(194,65,12,0.38)] cursor-pointer [transition:background-color_0.2s,transform_0.2s] hover:bg-destaque-hover hover:scale-105"
                        aria-label={chatEstaAberto ? "Fechar chat" : "Abrir chat"}
                    >
                        <FontAwesomeIcon
                            icon={chatEstaAberto ? faXmark : faCommentDots}
                            aria-hidden="true"
                        />
                    </button>
                </div>
            </div>
        </div>
    );
}
