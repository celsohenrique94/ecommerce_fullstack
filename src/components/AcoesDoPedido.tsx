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

            if (resultado.erro === "GENERICO") {
                setMensagem("Não foi possível continuar o pagamento. Tente novamente.");
            } else {
                setMensagem(
                    resultado.erro === "PAGO"
                        ? "Este pedido já foi pago."
                        : "O prazo de pagamento acabou. Refaça o pedido pelo carrinho."
                );
                router.refresh();
            }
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
        <div className="flex flex-col items-end gap-1.5 [@media(max-width:600px)]:items-stretch">
            <div className="flex gap-2 [@media(max-width:600px)]:flex-col">
                <button
                    className="px-4 py-2.5 text-[0.8rem] font-semibold font-[inherit] text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    type="button"
                    onClick={aoCancelar}
                    disabled={carregando}
                >
                    Cancelar
                </button>
                <button
                    className="px-4 py-2.5 text-[0.8rem] font-semibold font-[inherit] text-white bg-checkout border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed"
                    type="button"
                    onClick={aoPagar}
                    disabled={carregando}
                >
                    {carregando ? "Aguarde..." : "Pagar agora"}
                </button>
            </div>
            {mensagem && (
                <p role="alert" className="text-[0.8rem] text-[#b91c1c] text-right [@media(max-width:600px)]:text-left">
                    {mensagem}
                </p>
            )}
        </div>
    );
}