'use client'

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock } from '@fortawesome/free-solid-svg-icons';
import { usarCarrinho } from "@/lib/carrinho/carrinho";
import { criarPedido } from "@/lib/acoes/pedidos";

export interface BotaoCheckoutProps {
    className?: string;
    // Se vier, compra só estes itens (produto individual).
    // Se não vier, finaliza o carrinho inteiro.
    itens?: { id: number; quantidade: number }[];
    textoPadrao?: string;
}

export function BotaoCheckout({
    className = "",
    itens,
    textoPadrao = "Finalizar Pedido",
}: BotaoCheckoutProps) {
    const itensDoCarrinho = usarCarrinho((estado) => estado.itens);
    const [carregando, setCarregando] = useState(false);
    const [mensagemDeErro, setMensagemDeErro] = useState<string | null>(null);

    // Itens que serão comprados: os recebidos por props ou o carrinho
    const compraDireta = itens !== undefined;
    const itensDaCompra = compraDireta ? itens : itensDoCarrinho;
    const semItens = itensDaCompra.length === 0;

    useEffect(() => {
        const aoRestaurarPagina = (evento: PageTransitionEvent) => {
            if (evento.persisted) setCarregando(false);
        };
        window.addEventListener("pageshow", aoRestaurarPagina);
        return () => window.removeEventListener("pageshow", aoRestaurarPagina);
    }, []);

    async function aoClicarCheckout() {
        setCarregando(true);
        setMensagemDeErro(null);
        try {
            // Lê os itens no momento do clique (evita valor desatualizado)
            const itensParaComprar = compraDireta
                ? itens
                : usarCarrinho.getState().itens;

            const resultado = await criarPedido(itensParaComprar);

            if ("url" in resultado) {
                // O pedido já foi criado e reservou os itens. Limpar aqui evita que
                // reabrir a página de sucesso apague itens de outra compra.
                if (!compraDireta) {
                    usarCarrinho.setState({ itens: [] });
                }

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
                GENERICO: "Não foi possível iniciar o pagamento. Tente novamente.",
            };
            setMensagemDeErro(mensagens[resultado.erro]);
            setCarregando(false);
        } catch {
            setMensagemDeErro("Não foi possível iniciar o pagamento. Tente novamente.");
            setCarregando(false);
        }
    }

    return (
        <>
            <button
                className={className}
                onClick={aoClicarCheckout}
                disabled={semItens || carregando}
            >
                <FontAwesomeIcon icon={faLock} />{" "}
                {carregando
                    ? "Aguarde..."
                    : semItens
                    ? compraDireta ? "Produto indisponível" : "Carrinho vazio"
                    : textoPadrao}
            </button>
            {mensagemDeErro && (
                <p role="alert" className="mt-2 text-[0.8rem] text-[#b91c1c] text-center">
                    {mensagemDeErro}
                </p>
            )}
        </>
    );
}