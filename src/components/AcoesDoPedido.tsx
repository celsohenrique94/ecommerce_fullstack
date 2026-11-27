'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";
import { retomarPagamento, cancelarPedido } from "@/lib/acoes/meus-pedidos";

export function AcoesDoPedido({ pedidoId }: { pedidoId: number }) {
    const router = useRouter();
    const [carregando, setCarregando] = useState(false);
    const [mensagem, setMensagem] = useState<string | null>(null);

    async function aoPagar() {
        setCarregando(true);
        setMensagem(null);
        try {
            const resultado = await retomarPagamento(pedidoId);

            if ("url" in resultado) {
                window.location.href = resultado.url;
                return; // mantém travado durante o redirecionamento
            }

            setMensagem(
                resultado.erro === "PAGO"
                    ? "Este pedido já foi pago."
                    : "O prazo de pagamento acabou. Refaça o pedido pelo carrinho."
            );
            router.refresh(); // atualiza o status na lista
        } catch {
            setMensagem("Não foi possível continuar o pagamento. Tente novamente.");
        }
        setCarregando(false);
    }

    async function aoCancelar() {
        if (!window.confirm("Cancelar este pedido?")) return;
        setCarregando(true);
        setMensagem(null);
        try {
            const resultado = await cancelarPedido(pedidoId);

            if ("ok" in resultado) {
                router.refresh();
            } else {
                setMensagem(
                    resultado.erro === "PAGO"
                        ? "Este pedido já foi pago e não pode ser cancelado."
                        : "Não foi possível cancelar. Tente novamente."
                );
            }
        } catch {
            setMensagem("Não foi possível cancelar. Tente novamente.");
        }
        setCarregando(false);
    }

    return (
        <div className="pedidoAcoesColuna">
            <div className="pedidoAcoes">
                <button
                    className="botaoSecundario"
                    type="button"
                    onClick={aoCancelar}
                    disabled={carregando}
                >
                    Cancelar
                </button>
                <button
                    className="botaoPrimario"
                    type="button"
                    onClick={aoPagar}
                    disabled={carregando}
                >
                    {carregando ? "Aguarde..." : "Pagar agora"}
                </button>
            </div>
            {mensagem && (
                <p role="alert" className="erroPedido">
                    {mensagem}
                </p>
            )}
        </div>
    );
}