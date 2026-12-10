import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { auth } from '@clerk/nextjs/server';

import { AvisoDeErro } from '@/components/AvisoDeErro';
import { PaginaConteudo } from '@/components/PaginaConteudo';
import { PainelCartao } from '@/components/PainelCartao';

import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

import { formatarValor } from '@/lib/utils/formatar';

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
        <PaginaConteudo elemento="div">
            <PainelCartao>
                <h1 className="mb-2 text-[1.5rem] text-texto-item">Carregando seu pedido...</h1>
            </PainelCartao>
        </PaginaConteudo>
    );
}

function PagamentoIndisponivel() {
    return (
        <PaginaConteudo elemento="div">
            <PainelCartao className="mx-auto max-w-[560px] text-center">
                <h1 className="mb-2 text-[1.5rem] text-texto-item">
                    Não foi possível confirmar seu pagamento
                </h1>
                <p className="mb-5 text-[0.9rem] leading-[1.5] text-texto-suave">
                    Seu pedido não foi perdido. Tente novamente em instantes.
                </p>
                <div className="text-left">
                    <AvisoDeErro mensagem="Não conseguimos consultar o pagamento agora." />
                </div>
            </PainelCartao>
        </PaginaConteudo>
    );
}

async function ConteudoDoPagamentoFinalizado({ searchParams }: PropriedadesDaPagina) {
    const { session_id: idSessaoStripe } = await searchParams;
    const { userId: idUsuarioClerk } = await auth();
    if (!idSessaoStripe || !idUsuarioClerk) notFound();

    const pedido = await prisma.pedido.findUnique({
        where: { stripe_sessao_id: idSessaoStripe },
        include: { usuario: true },
    }).catch((erro) => {
        console.error('Erro ao consultar o pedido:', erro);
        return undefined;
    });

    if (pedido === undefined) return <PagamentoIndisponivel />;

    // Só o dono do pedido vê a página
    if (!pedido || pedido.usuario.clerk_id !== idUsuarioClerk) notFound();

    // Dados do cartão, direto do Stripe
    const sessaoCheckout = await stripe.checkout.sessions.retrieve(idSessaoStripe, {
        expand: ['payment_intent.payment_method'],
    }).catch((erro) => {
        console.error('Erro ao consultar a sessão de pagamento:', erro);
        return undefined;
    });

    if (sessaoCheckout === undefined) return <PagamentoIndisponivel />;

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
        <PaginaConteudo elemento="div">
            <PainelCartao className="mx-auto max-w-[560px] text-center">
                <div
                    className={`flex justify-center items-center mx-auto mt-2 mb-5 w-[76px] h-[76px] text-[1.8rem] rounded-full ${
                        pagamentoAprovado
                            ? 'text-[#16a34a] bg-[#dcfce7]'
                            : 'text-[#b45309] bg-[#fef3c7]'
                    }`}
                >
                    {pagamentoAprovado ? (
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-10 h-10"
                            aria-hidden="true"
                        >
                            <path d="M4 12.5l5 5L20 6.5" />
                        </svg>
                    ) : (
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-10 h-10"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>
                    )}
                </div>

                <h1 className="mb-2 text-[1.5rem] text-texto-item">
                    {pagamentoAprovado ? 'Pagamento aprovado!' : 'Confirmando seu pagamento...'}
                </h1>
                <p className="mb-6 text-[0.9rem] leading-[1.5] text-texto-suave">
                    {pagamentoAprovado ? (
                        <>
                            Obrigado, <strong className="text-texto-item">{primeiroNomeUsuario}</strong>! Recebemos o seu
                            pedido.
                        </>
                    ) : (
                        <>
                            Estamos aguardando a confirmação,{' '}
                            <strong className="text-texto-item">{primeiroNomeUsuario}</strong>. Atualize a página em alguns
                            segundos.
                        </>
                    )}
                </p>

                <div className="mb-5 [border:var(--bordaPadrao)] rounded-[10px] text-left">
                    <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                        <span>Pedido</span>
                        <strong className="text-texto-item">#{pedido.id}</strong>
                    </div>
                    <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                        <span>Método de pagamento</span>
                        <strong className="text-texto-item">
                            {cartaoUtilizado
                                ? `Cartão ${cartaoUtilizado.brand} final ${cartaoUtilizado.last4}`
                                : 'Cartão'}
                        </strong>
                    </div>
                    {pedido.cidade_entrega && pedido.uf_entrega && (
                        <>
                            <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                                <span>Entrega</span>
                                <strong className="text-texto-item">
                                    {pedido.cidade_entrega} - {pedido.uf_entrega}
                                </strong>
                            </div>
                            <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                                <span>Frete</span>
                                <strong className="text-texto-item">
                                    {pedido.frete_centavos === 0
                                        ? 'Grátis'
                                        : formatarValor(pedido.frete_centavos / 100)}
                                </strong>
                            </div>
                        </>
                    )}
                    {pedido.codigo_cupom && pedido.desconto_cupom_centavos > 0 && (
                        <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                            <span>Cupom ({pedido.codigo_cupom})</span>
                            <strong className="text-[#166534]">
                                -{formatarValor(pedido.desconto_cupom_centavos / 100)}
                            </strong>
                        </div>
                    )}
                    <div className="flex justify-between gap-3 px-[18px] py-3.5 text-[0.85rem] text-texto-suave [border-bottom:var(--bordaPadrao)] last:border-b-0">
                        <span>Total</span>
                        <strong className="text-texto-item">{formatarValor(pedido.total_centavos / 100)}</strong>
                    </div>
                </div>

                <Link href="/produto" className="inline-block px-5 py-2.5 text-[0.85rem] font-semibold text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg no-underline">
                    Voltar para a loja
                </Link>
            </PainelCartao>
        </PaginaConteudo>
    );
}