"use client";

import { useEffect, useState } from "react";

import { faLock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { criarPedido } from "@/lib/acoes/pedidos";
import { usarCarrinho } from "@/lib/carrinho/carrinho";

interface BotaoCheckoutProps {
    className?: string;
    cep?: string;
    codigoCupom?: string;
}

export function BotaoCheckout({
    className = "",
    cep = "",
    codigoCupom = "",
}: BotaoCheckoutProps) {
    const itensDoCarrinho = usarCarrinho((estado) => estado.itens);
    const [carregando, setCarregando] = useState(false);
    const [erroCheckout, setErroCheckout] = useState<{
        mensagem: string;
        contexto: string;
    } | null>(null);

    const semItens = itensDoCarrinho.length === 0;
    const cepNaoInformado = cep.trim() === "";
    const contextoAtual = `${cep.trim()}|${codigoCupom.trim()}|${semItens}`;
    const mensagemDeErro =
        erroCheckout?.contexto === contextoAtual ? erroCheckout.mensagem : null;

    // Destrava o botão se o cliente voltar do Stripe pelo botão Voltar e o navegador restaurar a página do bfcache.
    useEffect(() => {
        const aoRestaurarPagina = (evento: PageTransitionEvent) => {
            if (evento.persisted) setCarregando(false);
        };
        window.addEventListener("pageshow", aoRestaurarPagina);
        return () => window.removeEventListener("pageshow", aoRestaurarPagina);
    }, []);

    async function aoClicarCheckout() {
        setCarregando(true);
        setErroCheckout(null);
        try {
            // Lê os itens no momento do clique (evita valor desatualizado)
            const itensParaComprar = usarCarrinho.getState().itens;

            const cupomLimpo = codigoCupom.trim();
            const resultado = cupomLimpo
                ? await criarPedido(itensParaComprar, cep, cupomLimpo)
                : await criarPedido(itensParaComprar, cep);

            if ("url" in resultado) {
                // O pedido já foi criado e reservou os itens. Limpar aqui evita que
                // reabrir a página de sucesso apague itens de outra compra.
                usarCarrinho.setState({ itens: [] });

                window.location.href = resultado.url;
                return;
            }

            const mensagens = {
                NAO_AUTENTICADO: "Faça login para finalizar o pedido.",
                PRODUTO_INDISPONIVEL:
                    "Algum produto não está mais disponível.",
                ESTOQUE: `Estoque insuficiente${
                    resultado.produto ? `: ${resultado.produto}` : ""
                }. Ajuste a quantidade ou remova o item.`,
                PAGO: "Este pedido já foi pago. Confira em Meus Pedidos.",
                CEP_INVALIDO: "Informe um CEP válido para calcular o frete.",
                CEP_NAO_ENCONTRADO: "CEP não encontrado. Verifique os números digitados.",
                FRETE_INDISPONIVEL:
                    "Não foi possível calcular o frete agora. Tente novamente em instantes.",
                CUPOM_INVALIDO: "Cupom inválido ou inativo.",
                CUPOM_EXPIRADO: "Este cupom já expirou.",
                CUPOM_VALOR_MINIMO: "O valor do carrinho não atinge o mínimo deste cupom.",
                CUPOM_JA_UTILIZADO: "Você já utilizou este cupom em outro pedido.",
                GENERICO: "Não foi possível iniciar o pagamento. Tente novamente.",
            };
            setErroCheckout({
                mensagem: mensagens[resultado.erro],
                contexto: contextoAtual,
            });
            setCarregando(false);
        } catch {
            setErroCheckout({
                mensagem: "Não foi possível iniciar o pagamento. Tente novamente.",
                contexto: contextoAtual,
            });
            setCarregando(false);
        }
    }

    return (
        <>
            <button
                type="button"
                className={className}
                onClick={aoClicarCheckout}
                disabled={semItens || cepNaoInformado || carregando}
            >
                <FontAwesomeIcon icon={faLock} />{" "}
                {carregando
                    ? "Aguarde..."
                    : semItens
                      ? "Carrinho vazio"
                      : cepNaoInformado
                        ? "Informe o CEP para finalizar"
                        : "Finalizar Pedido"}
            </button>
            {mensagemDeErro && (
                <p role="alert" className="mt-2 text-[0.8rem] text-[#b91c1c] text-center">
                    {mensagemDeErro}
                </p>
            )}
        </>
    );
}
