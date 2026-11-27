"use server"

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";

import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

type ResultadoDeRetomarPagamento =
    | { url: string }
    | { erro: "NAO_AUTENTICADO" | "NAO_ENCONTRADO" | "EXPIRADO" | "PAGO" };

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

export async function retomarPagamento(idDoPedido: number): Promise<ResultadoDeRetomarPagamento> {

    const resultadoDaBusca = await buscarPedidoDoUsuarioLogado(idDoPedido);
    if ("naoAutenticado" in resultadoDaBusca) return { erro: "NAO_AUTENTICADO" };

    const { pedido } = resultadoDaBusca;
    if (!pedido) return { erro: "NAO_ENCONTRADO" };
    if (pedido.status === "PAGO") return { erro: "PAGO" };
    if (pedido.status !== "PENDENTE") return { erro: "EXPIRADO" };

    const sessaoDeCheckout = await stripe.checkout.sessions.retrieve(
        pedido.stripe_sessao_id
    );

    if (sessaoDeCheckout.status === "open" && sessaoDeCheckout.url) {
        return { url: sessaoDeCheckout.url };
    }
    if (sessaoDeCheckout.status === "complete") return { erro: "PAGO" };

    return { erro: "EXPIRADO" };
}

export async function cancelarPedido(idDoPedido: number): Promise<ResultadoDeCancelarPedido> {
    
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
        if (sessaoDeCheckout.status === "complete") return { erro: "PAGO" };
        if (sessaoDeCheckout.status !== "expired") return { erro: "GENERICO" };
    }

    const estoqueFoiDevolvido = await prisma.$transaction(async (transacao) => {
        const resultadoDoCancelamento = await transacao.pedido.updateMany({
            where: { id: pedido.id, status: "PENDENTE" },
            data: { status: "CANCELADO" },
        });

        if (resultadoDoCancelamento.count === 0) return false;

        for (const itemDoPedido of pedido.itens_pedido) {
            await transacao.produto.update({
                where: { id: itemDoPedido.produto_id },
                data: { estoque: { increment: itemDoPedido.quantidade } },
            });
        }

        return true;
    });

    if (estoqueFoiDevolvido) {
        updateTag("produtos");
        updateTag("produto");
    }

    return { ok: true };
}