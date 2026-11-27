import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export async function POST(requisicao: Request) {
    const corpoBrutoDaRequisicao = await requisicao.text();
    const assinaturaDoStripe = requisicao.headers.get("stripe-signature");

    if (!assinaturaDoStripe) {
        return NextResponse.json({ erro: "Sem assinatura" }, { status: 400 });
    }

    let eventoDoStripe: Stripe.Event;
    try {
        eventoDoStripe = stripe.webhooks.constructEvent(
            corpoBrutoDaRequisicao,
            assinaturaDoStripe,
            process.env.STRIPE_WEBHOOK_SECRET!
        );
    } catch {
        return NextResponse.json({ erro: "Assinatura inválida" }, { status: 400 });
    }

    if (eventoDoStripe.type === "checkout.session.completed") {
        const sessaoDeCheckoutConcluida = eventoDoStripe.data.object;

        if (sessaoDeCheckoutConcluida.payment_status === "paid") {
            await prisma.pedido.updateMany({
                where: {
                    stripe_sessao_id: sessaoDeCheckoutConcluida.id,
                    status: "PENDENTE",
                },
                data: { status: "PAGO" },
            });
        }
    }

    if (eventoDoStripe.type === "checkout.session.expired") {
        const sessaoDeCheckoutExpirada = eventoDoStripe.data.object;
        let estoqueFoiDevolvido = false;

        await prisma.$transaction(async (transacao) => {
            const resultadoDoCancelamento = await transacao.pedido.updateMany({
                where: {
                    stripe_sessao_id: sessaoDeCheckoutExpirada.id,
                    status: "PENDENTE",
                },
                data: { status: "CANCELADO" },
            });

            if (resultadoDoCancelamento.count === 0) return;

            const pedidoCancelado = await transacao.pedido.findUnique({
                where: { stripe_sessao_id: sessaoDeCheckoutExpirada.id },
                include: { itens_pedido: true },
            });

            if (!pedidoCancelado) return;

            for (const itemDoPedido of pedidoCancelado.itens_pedido) {
                await transacao.produto.update({
                    where: { id: itemDoPedido.produto_id },
                    data: { estoque: { increment: itemDoPedido.quantidade } },
                });
            }

            estoqueFoiDevolvido = true;
        });

        if (estoqueFoiDevolvido) {
            revalidateTag("produtos", { expire: 0 });
            revalidateTag("produto", { expire: 0 });
        }
    }

    return NextResponse.json({ recebido: true });
}