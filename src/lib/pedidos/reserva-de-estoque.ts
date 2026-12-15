import { updateTag } from "next/cache";

import { prisma } from "@/lib/prisma";

export interface EnderecoEntregaConfirmado {
    cep?: string | null;
    cidade?: string | null;
    uf?: string | null;
}

function montarAtualizacaoEnderecoEntrega(endereco?: EnderecoEntregaConfirmado) {
    if (!endereco) return {};

    const cepLimpo = endereco.cep?.replace(/\D/g, "") ?? "";
    const cidadeLimpa = endereco.cidade?.trim().slice(0, 100) ?? "";
    const ufLimpa = endereco.uf?.trim().toUpperCase().slice(0, 2) ?? "";

    return {
        ...(cepLimpo.length === 8 ? { cep_entrega: cepLimpo } : {}),
        ...(cidadeLimpa.length > 0 ? { cidade_entrega: cidadeLimpa } : {}),
        ...(ufLimpa.length === 2 ? { uf_entrega: ufLimpa } : {}),
    };
}

/**
 * Confirma o pagamento de um pedido pendente a partir do id da sessão do Stripe.
 *
 * É idempotente: o filtro `status: "PENDENTE"` garante que um evento repetido
 * (o Stripe reenvia webhooks) não altere nada depois da primeira confirmação.
 *
 * @returns `true` apenas quando esta chamada mudou o pedido para `PAGO`.
 */
export async function confirmarPagamentoDoPedido(
    stripeSessaoId: string,
    enderecoEntrega?: EnderecoEntregaConfirmado
): Promise<boolean> {
    const resultadoDaConfirmacao = await prisma.pedido.updateMany({
        where: { stripe_sessao_id: stripeSessaoId, status: "PENDENTE" },
        data: {
            status: "PAGO",
            ...montarAtualizacaoEnderecoEntrega(enderecoEntrega),
        },
    });

    return resultadoDaConfirmacao.count > 0;
}

/**
 * Cancela um pedido pendente e devolve ao estoque a quantidade que estava reservada.
 *
 * A troca de status e a devolução do estoque acontecem na mesma transação e só
 * ocorrem se o pedido ainda estiver `PENDENTE`. Assim, mesmo que o evento chegue
 * várias vezes (ou junto com um cancelamento manual), o estoque é devolvido
 * uma única vez.
 *
 * @returns `true` apenas quando esta chamada cancelou o pedido e devolveu o estoque.
 */
export async function cancelarReservaDoPedido(stripeSessaoId: string): Promise<boolean> {
    return prisma.$transaction(async (transacao) => {
        const resultadoDoCancelamento = await transacao.pedido.updateMany({
            where: { stripe_sessao_id: stripeSessaoId, status: "PENDENTE" },
            data: { status: "CANCELADO" },
        });

        if (resultadoDoCancelamento.count === 0) return false;

        const pedidoCancelado = await transacao.pedido.findUnique({
            where: { stripe_sessao_id: stripeSessaoId },
            include: { itens_pedido: true },
        });

        if (!pedidoCancelado) return false;

        for (const itemDoPedido of pedidoCancelado.itens_pedido) {
            await transacao.produto.update({
                where: { id: itemDoPedido.produto_id },
                data: { estoque: { increment: itemDoPedido.quantidade } },
            });
        }

        return true;
    });
}

// Só para Server Actions: updateTag não funciona em Route Handlers (o webhook do Stripe usa revalidateTag).
export async function liberarReservaEInvalidarCache(stripeSessaoId: string): Promise<boolean> {
    const estoqueFoiDevolvido = await cancelarReservaDoPedido(stripeSessaoId);

    if (estoqueFoiDevolvido) {
        updateTag("produtos");
        updateTag("produto");
    }

    return estoqueFoiDevolvido;
}
