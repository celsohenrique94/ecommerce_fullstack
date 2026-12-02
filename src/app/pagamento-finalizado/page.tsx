import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { auth } from '@clerk/nextjs/server';

import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

import { formatarValor } from '@/lib/utils/formatar';

import './pagamento-finalizado.css';

type PropriedadesDaPagina = { searchParams: Promise<{ session_id?: string }>; };

export default function PagamentoFinalizado({ searchParams }: PropriedadesDaPagina) {
    return (
        <main>
            <Suspense fallback={<CarregandoPagamentoFinalizado />}>
                <ConteudoDoPagamentoFinalizado searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

function CarregandoPagamentoFinalizado() {
    return (
        <div className="paginaConteudo">
            <div className="painelCartao">
                <h1 className="tituloAprovado">Carregando seu pedido...</h1>
            </div>
        </div>
    );
}

async function ConteudoDoPagamentoFinalizado({ searchParams }: PropriedadesDaPagina) {
    const { session_id: idSessaoStripe } = await searchParams;
    const { userId: idUsuarioClerk } = await auth();
    if (!idSessaoStripe || !idUsuarioClerk) notFound();

    const pedido = await prisma.pedido.findUnique({
        where: { stripe_sessao_id: idSessaoStripe },
        include: { usuario: true },
    });

    // Só o dono do pedido vê a página
    if (!pedido || pedido.usuario.clerk_id !== idUsuarioClerk) notFound();

    // Dados do cartão, direto do Stripe
    const sessaoCheckout = await stripe.checkout.sessions.retrieve(idSessaoStripe, {
        expand: ['payment_intent.payment_method'],
    });
    const intencaoPagamento = sessaoCheckout.payment_intent;
    const metodoPagamento =
        typeof intencaoPagamento === 'object' &&
        intencaoPagamento &&
        typeof intencaoPagamento.payment_method === 'object'
            ? intencaoPagamento.payment_method
            : null;
    const cartaoUtilizado = metodoPagamento?.card;

    const pagamentoAprovado = pedido.status === 'PAGO';
    const primeiroNomeUsuario = pedido.usuario.nome.split(' ')[0];

    return (
        <div className="paginaConteudo">
            <div className="painelCartao painelAprovado">
                <div className="iconeAprovado">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M4 12.5l5 5L20 6.5" />
                    </svg>
                </div>

                <h1 className="tituloAprovado">
                    {pagamentoAprovado ? 'Pagamento aprovado!' : 'Confirmando seu pagamento...'}
                </h1>
                <p className="textoAprovado">
                    {pagamentoAprovado ? (
                        <>
                            Obrigado, <strong>{primeiroNomeUsuario}</strong>! Recebemos o seu
                            pedido.
                        </>
                    ) : (
                        <>
                            Estamos aguardando a confirmação,{' '}
                            <strong>{primeiroNomeUsuario}</strong>. Atualize a página em alguns
                            segundos.
                        </>
                    )}
                </p>

                <div className="resumoAprovado">
                    <div className="linhaAprovado">
                        <span>Pedido</span>
                        <strong>#{pedido.id}</strong>
                    </div>
                    <div className="linhaAprovado">
                        <span>Método de pagamento</span>
                        <strong>
                            {cartaoUtilizado
                                ? `Cartão ${cartaoUtilizado.brand} final ${cartaoUtilizado.last4}`
                                : 'Cartão'}
                        </strong>
                    </div>
                    <div className="linhaAprovado">
                        <span>Total</span>
                        <strong>{formatarValor(pedido.total_centavos / 100)}</strong>
                    </div>
                </div>

                <Link href="/produto" className="botaoVoltar">
                    Voltar para a loja
                </Link>
            </div>
        </div>
    );
}