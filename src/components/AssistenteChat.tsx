"use client";

import { useEffect, useRef, useState } from "react";

import {
    usarConversaDoAssistente,
    type MensagemDaConversa,
} from "@/lib/agente/estado-da-conversa";
import { dividirMensagemEmTrechosFormatados } from "@/lib/agente/formatacao-de-mensagem";
import { usarCarrinho } from "@/lib/carrinho/carrinho";

import estilos from "./assistente.module.css";

type AcaoParaONavegador =
    | { tipo: "adicionar_ao_carrinho"; produtoId: number; quantidade: number }
    | { tipo: "remover_do_carrinho"; produtoId: number };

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

    // Rola a conversa para baixo sempre que chega mensagem nova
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
        <div className={estilos.container}>
            {chatEstaAberto && (
                <div className={estilos.janela}>
                    <div className={estilos.cabecalho}>Assistente da loja</div>

                    <div className={estilos.listaDeMensagens}>
                        {mensagensDaConversa.map((mensagem, posicao) => (
                            <div
                                key={posicao}
                                className={`${estilos.mensagem} ${
                                    mensagem.role === "user"
                                        ? estilos.mensagemDoCliente
                                        : estilos.mensagemDoAssistente
                                }`}
                            >
                                {mensagem.role === "assistant" ? (
                                    <ConteudoDaMensagem conteudo={mensagem.content} />
                                ) : (
                                    mensagem.content
                                )}
                            </div>
                        ))}

                        {estaAguardandoResposta && <div className={estilos.digitando}>Digitando...</div>}
                        <div ref={fimDasMensagensRef} />
                    </div>

                    <div className={estilos.areaDeEnvio}>
                        <input
                            value={textoDigitado}
                            onChange={(evento) => setTextoDigitado(evento.target.value)}
                            onKeyDown={(evento) => evento.key === "Enter" && enviarMensagem()}
                            placeholder="Digite sua mensagem..."
                            className={estilos.campoDeTexto}
                        />
                        <button
                            onClick={enviarMensagem}
                            disabled={estaAguardandoResposta}
                            className={estilos.botaoEnviar}
                        >
                            Enviar
                        </button>
                    </div>
                </div>
            )}

            <button
                onClick={alternarChat}
                className={estilos.botaoFlutuante}
                aria-label="Abrir chat"
            >
                {chatEstaAberto ? "✕" : "💬"}
            </button>
        </div>
    );
}
