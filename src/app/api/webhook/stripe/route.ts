import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { cancelarReservaDoPedido, confirmarPagamentoDoPedido } from "@/lib/pedidos/reserva-de-estoque";
import { stripe } from "@/lib/stripe";

export async function POST(requisicao: Request) {
    const corpoBrutoDaRequisicao = await requisicao.text();
    const assinaturaDoStripe = requisicao.headers.get("stripe-signature");

    if (!assinaturaDoStripe) {
        return NextResponse.json({ erro: "Sem assinatura" }, { status: 400 });
    }

    const segredoWebhook = process.env.STRIPE_WEBHOOK_SECRET;
    if (!segredoWebhook) {
        console.error("STRIPE_WEBHOOK_SECRET não está configurado no ambiente.");
        return NextResponse.json({ erro: "Webhook não configurado" }, { status: 500 });
    }

    let eventoDoStripe: Stripe.Event;
    try {
        eventoDoStripe = stripe.webhooks.constructEvent(
            corpoBrutoDaRequisicao,
            assinaturaDoStripe,
            segredoWebhook
        );
    } catch {
        return NextResponse.json({ erro: "Assinatura inválida" }, { status: 400 });
    }

    try {
        if (eventoDoStripe.type === "checkout.session.completed") {
            const sessaoDeCheckoutConcluida = eventoDoStripe.data.object;

            // Somente cartão: quando a sessão conclui, o pagamento já está confirmado.
            if (sessaoDeCheckoutConcluida.payment_status === "paid") {
                const enderecoStripe =
                    sessaoDeCheckoutConcluida.collected_information?.shipping_details?.address ??
                    sessaoDeCheckoutConcluida.customer_details?.address;

                await confirmarPagamentoDoPedido(
                    sessaoDeCheckoutConcluida.id,
                    enderecoStripe
                        ? {
                              cep: enderecoStripe.postal_code,
                              cidade: enderecoStripe.city,
                              uf: enderecoStripe.state,
                          }
                        : undefined
                );
            }
        }

        if (eventoDoStripe.type === "checkout.session.expired") {
            const sessaoDeCheckoutExpirada = eventoDoStripe.data.object;
            const estoqueFoiDevolvido = await cancelarReservaDoPedido(
                sessaoDeCheckoutExpirada.id
            );

            if (estoqueFoiDevolvido) {
                // Route Handlers não suportam updateTag; expire: 0 força invalidação imediata do estoque devolvido.
                revalidateTag("produtos", { expire: 0 });
                revalidateTag("produto", { expire: 0 });
            }
        }

        return NextResponse.json({ recebido: true });
    } catch (erro) {
        console.error("Erro ao processar webhook do Stripe:", erro);
        return NextResponse.json(
            { erro: "Erro ao processar webhook" },
            { status: 500 }
        );
    }
}
