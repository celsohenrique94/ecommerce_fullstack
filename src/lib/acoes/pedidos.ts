"use server"

import { createHash } from "node:crypto";

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";

import { cancelarReservaDoPedido, confirmarPagamentoDoPedido } from "@/lib/pedidos/reserva-de-estoque";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { calcularFreteEmCentavos } from "@/lib/utils/frete";
import { calcularPrecoComDesconto } from "@/lib/utils/preco";

import { consultarFretePorCep } from "./frete";

interface ItemDoCarrinho {
    id: number;
    quantidade: number;
}

type ResultadoDoPedido =
    | { url: string }
    | {
          erro:
              | "NAO_AUTENTICADO"
              | "PRODUTO_INDISPONIVEL"
              | "ESTOQUE"
              | "PAGO"
              | "CEP_INVALIDO"
              | "CEP_NAO_ENCONTRADO"
              | "FRETE_INDISPONIVEL"
              | "GENERICO";
          produto?: string;
      };

// Usado para desfazer a transação quando falta estoque
class SemEstoqueError extends Error {
    constructor(public nomeDoProduto: string) {
        super("Estoque insuficiente");
    }
}

export async function criarPedido(
    itensDoCarrinho: ItemDoCarrinho[],
    cepInformado: string
): Promise<ResultadoDoPedido> {
    
    const { userId: idDoUsuarioNoClerk } = await auth();
    if (!idDoUsuarioNoClerk) return { erro: "NAO_AUTENTICADO" };

    const usuarioDoBanco = await prisma.usuario.findUnique({
        where: { clerk_id: idDoUsuarioNoClerk },
        select: { id: true },
    });
    if (!usuarioDoBanco) return { erro: "GENERICO" };

    if (!Array.isArray(itensDoCarrinho) || itensDoCarrinho.length === 0) {
        return { erro: "GENERICO" };
    }

    const idsInformados = new Set<number>();
    for (const itemDoCarrinho of itensDoCarrinho) {
        const itemValido =
            Number.isInteger(itemDoCarrinho.id) &&
            itemDoCarrinho.id > 0 &&
            Number.isInteger(itemDoCarrinho.quantidade) &&
            itemDoCarrinho.quantidade > 0 &&
            !idsInformados.has(itemDoCarrinho.id);

        if (!itemValido) {
            return { erro: "GENERICO" };
        }

        idsInformados.add(itemDoCarrinho.id);
    }

    const resultadoFrete = await consultarFretePorCep(cepInformado);

    if (!resultadoFrete.sucesso) {
        if (resultadoFrete.codigo === "CEP_INVALIDO") {
            return { erro: "CEP_INVALIDO" };
        }
        if (resultadoFrete.codigo === "CEP_NAO_ENCONTRADO") {
            return { erro: "CEP_NAO_ENCONTRADO" };
        }
        return { erro: "FRETE_INDISPONIVEL" };
    }

    const dadosFrete = resultadoFrete.dados;

    const itensOrdenadosPorId = [...itensDoCarrinho].sort(
        (itemA, itemB) => itemA.id - itemB.id
    );

    const produtosDoBanco = await prisma.produto.findMany({
        where: {
            id: { in: itensOrdenadosPorId.map((itemDoCarrinho) => itemDoCarrinho.id) },
            ativo: true,
        },
        select: { id: true, nome: true, preco_centavos: true, desconto_percentual: true, estoque: true },
    });

    if (produtosDoBanco.length !== itensOrdenadosPorId.length) {
        return { erro: "PRODUTO_INDISPONIVEL" };
    }

    const buscarProdutoDoItem = (itemDoCarrinho: ItemDoCarrinho) =>
        produtosDoBanco.find((produto) => produto.id === itemDoCarrinho.id)!;

    for (const itemDoCarrinho of itensOrdenadosPorId) {
        const produto = buscarProdutoDoItem(itemDoCarrinho);
        if (produto.estoque < itemDoCarrinho.quantidade) {
            return { erro: "ESTOQUE", produto: produto.nome };
        }
    }

    const obterPrecoEfetivoEmCentavos = (produto: (typeof produtosDoBanco)[number]) =>
        calcularPrecoComDesconto(produto.preco_centavos, produto.desconto_percentual);

    const subtotalEmCentavos = itensOrdenadosPorId.reduce((somaAcumulada, itemDoCarrinho) => {
        const produto = buscarProdutoDoItem(itemDoCarrinho);
        return somaAcumulada + obterPrecoEfetivoEmCentavos(produto) * itemDoCarrinho.quantidade;
    }, 0);

    const freteEmCentavos = calcularFreteEmCentavos(
        subtotalEmCentavos,
        dadosFrete.freteBaseCentavos
    );
    const totalEmCentavos = subtotalEmCentavos + freteEmCentavos;

    // Reaproveita pedido pendente idêntico, se a sessão do Stripe ainda estiver aberta
    const assinaturaDoCarrinho = itensOrdenadosPorId
        .map((itemDoCarrinho) => `${itemDoCarrinho.id}x${itemDoCarrinho.quantidade}`)
        .join(",");

    const pedidosPendentesDoUsuario = await prisma.pedido.findMany({
        where: {
            usuario_id: usuarioDoBanco.id,
            status: "PENDENTE",
            total_centavos: totalEmCentavos,
            frete_centavos: freteEmCentavos,
            cep_entrega: dadosFrete.cep,
        },
        include: { itens_pedido: true },
        orderBy: { id: "desc" },
        take: 5,
    });

    for (const pedidoPendente of pedidosPendentesDoUsuario) {
        const assinaturaDoPedidoPendente = [...pedidoPendente.itens_pedido]
            .sort((itemA, itemB) => itemA.produto_id - itemB.produto_id)
            .map((itemDoPedido) => `${itemDoPedido.produto_id}x${itemDoPedido.quantidade}`)
            .join(",");

        if (assinaturaDoPedidoPendente !== assinaturaDoCarrinho) continue;

        const sessaoJaExistente = await stripe.checkout.sessions.retrieve(
            pedidoPendente.stripe_sessao_id
        );

        if (sessaoJaExistente.status === "open" && sessaoJaExistente.url) {
            return { url: sessaoJaExistente.url };
        }

        // Pagamento concluído sem o webhook ter chegado: confirma para não cobrar de novo.
        if (
            sessaoJaExistente.status === "complete" &&
            sessaoJaExistente.payment_status === "paid"
        ) {
            await confirmarPagamentoDoPedido(pedidoPendente.stripe_sessao_id);
            return { erro: "PAGO" };
        }

        // Sessão expirada sem webhook: devolve a reserva antes de criar outro pedido.
        if (sessaoJaExistente.status === "expired") {
            const estoqueFoiDevolvido = await cancelarReservaDoPedido(
                pedidoPendente.stripe_sessao_id
            );

            if (estoqueFoiDevolvido) {
                updateTag("produtos");
                updateTag("produto");
            }
        }
    }

    // Chave de idempotência: evita criar duas sessões para o mesmo clique duplicado
    const ultimoPedidoDoUsuario = await prisma.pedido.findFirst({
        where: { usuario_id: usuarioDoBanco.id },
        orderBy: { id: "desc" },
        select: { id: true },
    });

    const chaveDeIdempotencia = createHash("sha256")
        .update(
            [
                usuarioDoBanco.id,
                ultimoPedidoDoUsuario?.id ?? 0,
                totalEmCentavos,
                freteEmCentavos,
                dadosFrete.cep,
                assinaturaDoCarrinho,
            ].join("|")
        )
        .digest("hex");

    const descricaoFreteStripe =
        freteEmCentavos === 0
            ? `Frete grátis (${dadosFrete.cidade} - ${dadosFrete.uf})`
            : `Frete ${dadosFrete.regiao} (${dadosFrete.cidade} - ${dadosFrete.uf}) — ${dadosFrete.prazoTexto}`;

    const MINUTOS_PARA_EXPIRAR_SESSAO = 31; // O Stripe exige no mínimo 30
    const sessaoDeCheckout = await stripe.checkout.sessions.create(
        {
            mode: "payment",
            // Somente cartão: não existe tratamento para pagamentos assíncronos (Pix, boleto).
            allowed_payment_method_types: ["card"],
            expires_at: Math.floor(Date.now() / 1000) + MINUTOS_PARA_EXPIRAR_SESSAO * 60,
            shipping_address_collection: {
                allowed_countries: ["BR"],
            },
            shipping_options: [
                {
                    shipping_rate_data: {
                        type: "fixed_amount",
                        fixed_amount: {
                            amount: freteEmCentavos,
                            currency: "brl",
                        },
                        display_name: descricaoFreteStripe,
                    },
                },
            ],
            line_items: itensOrdenadosPorId.map((itemDoCarrinho) => {
                const produto = buscarProdutoDoItem(itemDoCarrinho);
                return {
                    quantity: itemDoCarrinho.quantidade,
                    price_data: {
                        currency: "brl",
                        unit_amount: obterPrecoEfetivoEmCentavos(produto),
                        product_data: { name: produto.nome },
                    },
                };
            }),
            success_url: `${process.env.NEXT_PUBLIC_URL}/pagamento-finalizado?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_URL}/carrinho`,
        },
        { idempotencyKey: chaveDeIdempotencia }
    );

    const urlDePagamento = sessaoDeCheckout.url;
    if (!urlDePagamento) return { erro: "GENERICO" };

    try {
        await prisma.$transaction(async (transacao) => {
            for (const itemDoCarrinho of itensOrdenadosPorId) {
                // Verifica e baixa o estoque em uma única operação atômica
                const resultadoDaBaixa = await transacao.produto.updateMany({
                    where: {
                        id: itemDoCarrinho.id,
                        estoque: { gte: itemDoCarrinho.quantidade },
                    },
                    data: { estoque: { decrement: itemDoCarrinho.quantidade } },
                });

                if (resultadoDaBaixa.count === 0) {
                    throw new SemEstoqueError(buscarProdutoDoItem(itemDoCarrinho).nome);
                }
            }

            await transacao.pedido.create({
                data: {
                    usuario_id: usuarioDoBanco.id,
                    total_centavos: totalEmCentavos,
                    frete_centavos: freteEmCentavos,
                    cep_entrega: dadosFrete.cep,
                    cidade_entrega: dadosFrete.cidade,
                    uf_entrega: dadosFrete.uf,
                    stripe_sessao_id: sessaoDeCheckout.id,
                    itens_pedido: {
                        create: itensOrdenadosPorId.map((itemDoCarrinho) => ({
                            produto_id: itemDoCarrinho.id,
                            quantidade: itemDoCarrinho.quantidade,
                            preco_unidade: obterPrecoEfetivoEmCentavos(
                                buscarProdutoDoItem(itemDoCarrinho)
                            ),
                        })),
                    },
                },
            });
        });
    } catch (erroAoReservarEstoque) {
        const codigoDoErroPrisma = (erroAoReservarEstoque as { code?: string }).code;

        // P2002: outro clique já gravou o pedido desta sessão (a transação foi desfeita,
        // então o estoque não foi baixado duas vezes)
        if (codigoDoErroPrisma === "P2002") {
            return { url: urlDePagamento };
        }

        // Se existe pedido para esta sessão, ela é legítima e não pode ser expirada
        const pedidoDessaSessao = await prisma.pedido.findUnique({
            where: { stripe_sessao_id: sessaoDeCheckout.id },
            select: { id: true },
        });
        if (pedidoDessaSessao) {
            return { url: urlDePagamento };
        }

        await stripe.checkout.sessions.expire(sessaoDeCheckout.id);

        if (erroAoReservarEstoque instanceof SemEstoqueError) {
            return { erro: "ESTOQUE", produto: erroAoReservarEstoque.nomeDoProduto };
        }

        throw erroAoReservarEstoque;
    }

    updateTag("produtos");
    updateTag("produto");

    return { url: urlDePagamento };
}