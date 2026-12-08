"use server"

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";

import { cancelarReservaDoPedido, confirmarPagamentoDoPedido } from "@/lib/pedidos/reserva-de-estoque";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

type ResultadoDeRetomarPagamento =
    | { url: string }
    | { erro: "NAO_AUTENTICADO" | "NAO_ENCONTRADO" | "EXPIRADO" | "PAGO" | "GENERICO" };

type ResultadoDeCancelarPedido =
    | { ok: true }
    | { erro: "NAO_AUTENTICADO" | "NAO_ENCONTRADO" | "PAGO" | "GENERICO" };

async function buscarPedidoDoUsuarioLogado(idDoPedido: number) {
    const { userId: idDoUsuarioNoClerk } = await auth();
    if (!idDoUsuarioNoClerk) return { naoAutenticado: true as const };

    const pedido = await prisma.pedido.findFirst({
        where: { id: idDoPedido, usuario: { clerk_id: idDoUsuarioNoClerk } },
        include: { itens_pedido: true },
    });

    return { pedido };
}

async function liberarReservaEInvalidarCache(stripeSessaoId: string): Promise<boolean> {
    const estoqueFoiDevolvido = await cancelarReservaDoPedido(stripeSessaoId);

    if (estoqueFoiDevolvido) {
        updateTag("produtos");
        updateTag("produto");
    }

    return estoqueFoiDevolvido;
}

export async function retomarPagamento(idDoPedido: number): Promise<ResultadoDeRetomarPagamento> {
    try {
        const resultadoDaBusca = await buscarPedidoDoUsuarioLogado(idDoPedido);
        if ("naoAutenticado" in resultadoDaBusca) return { erro: "NAO_AUTENTICADO" };

        const { pedido } = resultadoDaBusca;
        if (!pedido) return { erro: "NAO_ENCONTRADO" };
        if (pedido.status === "PAGO") return { erro: "PAGO" };
        if (pedido.status !== "PENDENTE") return { erro: "EXPIRADO" };

        const sessaoDeCheckout = await stripe.checkout.sessions.retrieve(
            pedido.stripe_sessao_id
        );

        // Sessão ainda aberta: o cliente pode continuar o pagamento.
        if (sessaoDeCheckout.status === "open" && sessaoDeCheckout.url) {
            return { url: sessaoDeCheckout.url };
        }

        // Pagamento concluído, mas o webhook pode ter sido perdido: confirma no banco.
        if (
            sessaoDeCheckout.status === "complete" &&
            sessaoDeCheckout.payment_status === "paid"
        ) {
            await confirmarPagamentoDoPedido(pedido.stripe_sessao_id);
            return { erro: "PAGO" };
        }

        // Sessão expirada sem webhook: devolve a reserva de estoque antes de avisar.
        if (sessaoDeCheckout.status === "expired") {
            await liberarReservaEInvalidarCache(pedido.stripe_sessao_id);
        }

        return { erro: "EXPIRADO" };
    } catch (erro) {
        console.error("Erro ao retomar pagamento:", erro);
        return { erro: "GENERICO" };
    }
}

export async function cancelarPedido(idDoPedido: number): Promise<ResultadoDeCancelarPedido> {
    try {
        const resultadoDaBusca = await buscarPedidoDoUsuarioLogado(idDoPedido);
        if ("naoAutenticado" in resultadoDaBusca) return { erro: "NAO_AUTENTICADO" };

        const { pedido } = resultadoDaBusca;
        if (!pedido) return { erro: "NAO_ENCONTRADO" };
        if (pedido.status === "PAGO") return { erro: "PAGO" };
        if (pedido.status !== "PENDENTE") return { ok: true };

        try {
            await stripe.checkout.sessions.expire(pedido.stripe_sessao_id);
        } catch {
            // Se a sessão não pôde ser expirada, confere o estado real dela no Stripe
            const sessaoDeCheckout = await stripe.checkout.sessions.retrieve(
                pedido.stripe_sessao_id
            );

            if (sessaoDeCheckout.status === "complete") {
                if (sessaoDeCheckout.payment_status === "paid") {
                    await confirmarPagamentoDoPedido(pedido.stripe_sessao_id);
                    return { erro: "PAGO" };
                }

                return { erro: "GENERICO" };
            }

            if (sessaoDeCheckout.status !== "expired") return { erro: "GENERICO" };
        }

        await liberarReservaEInvalidarCache(pedido.stripe_sessao_id);

        return { ok: true };
    } catch (erro) {
        console.error("Erro ao cancelar pedido:", erro);
        return { erro: "GENERICO" };
    }
}
