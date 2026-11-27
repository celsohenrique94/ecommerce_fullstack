import Link from 'next/link';
import { notFound } from 'next/navigation';

import { auth } from '@clerk/nextjs/server';

import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

import { formatarValor } from '../utils/formatar';
import { LimparCarrinho } from './LimparCarrinho'; // o componente de cliente que te passei

import './pagamento-finalizado.css';

export default async function PagamentoFinalizado({ searchParams }: { searchParams: Promise<{ session_id?: string }>; }) {
    const { session_id: idSessaoStripe } = await searchParams;
    const { userId: idUsuarioClerk } = await auth(); // Coleta o ID do usuario
    if (!idSessaoStripe || !idUsuarioClerk) notFound(); // Verifica a sessão e o usuario.

    const pedido = await prisma.pedido.findUnique({  // Acessa o pedido usando o stripe_id
        where: { stripe_sessao_id: idSessaoStripe },
        include: { usuario: true }, // Coleta o registro do usuário ligado ao pedido
    });

    if (!pedido || pedido.usuario.clerk_id !== idUsuarioClerk) notFound(); // Só o dono do pedido vê a página

    const sessaoCheckout = await stripe.checkout.sessions.retrieve(idSessaoStripe, { // Dados do cartão, direto do Stripe
        expand: ['payment_intent.payment_method'],
    });
    const intencaoPagamento = sessaoCheckout.payment_intent;
    const metodoPagamento =
        typeof intencaoPagamento === 'object' && intencaoPagamento && typeof intencaoPagamento.payment_method === 'object'
            ? intencaoPagamento.payment_method
            : null;
    const cartaoUtilizado = metodoPagamento?.card;

    const pagamentoAprovado = pedido.status === 'PAGO';
    const primeiroNomeUsuario = pedido.usuario.nome.split(' ')[0];

    return (
        <div>
            <main>
                <div className="paginaPgtoFinalizado">
                    <div className="painelCartaoPgto painelAprovado">
                        {pagamentoAprovado && <LimparCarrinho />}

                        <div className="iconeAprovado">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 12.5l5 5L20 6.5" />
                            </svg>
                        </div>

                        <h1 className="tituloAprovado">
                            {pagamentoAprovado ? 'Pagamento aprovado!' : 'Confirmando seu pagamento...'}
                        </h1>
                        <p className="textoAprovado">
                            {pagamentoAprovado
                                ? <>Obrigado, <strong>{primeiroNomeUsuario}</strong>! Recebemos o seu pedido.</>
                                : <>Estamos aguardando a confirmação, <strong>{primeiroNomeUsuario}</strong>. Atualize a página em alguns segundos.</>}
                        </p>

                        <div className="resumoAprovado">
                            <div className="linhaAprovado"><span>Pedido</span><strong>#{pedido.id}</strong></div>
                            <div className="linhaAprovado">
                                <span>Método de pagamento</span>
                                <strong>{cartaoUtilizado ? `Cartão ${cartaoUtilizado.brand} final ${cartaoUtilizado.last4}` : 'Cartão'}</strong>
                            </div>
                            <div className="linhaAprovado"><span>Total</span><strong>{formatarValor(pedido.total_centavos / 100)}</strong></div>
                        </div>

                        <Link href="/produto" className="botaoVoltar">Voltar para a loja</Link>
                    </div>
                </div>
            </main>
        </div>
    );
}