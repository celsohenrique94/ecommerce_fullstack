"use server"

import { createHash } from "node:crypto";

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";

import { cancelarReservaDoPedido, confirmarPagamentoDoPedido } from "@/lib/pedidos/reserva-de-estoque";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
    calcularDescontoCupomEmCentavos,
    codigoCupomEhValido,
    cupomEstaExpirado,
    normalizarCodigoCupom,
} from "@/lib/utils/cupom";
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
              | "CUPOM_INVALIDO"
              | "CUPOM_EXPIRADO"
              | "CUPOM_VALOR_MINIMO"
              | "CUPOM_JA_UTILIZADO"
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
    cepInformado: string,
    codigoCupomInformado?: string
): Promise<ResultadoDoPedido> {
    try {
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

    // Ordena por id para adquirir locks na mesma ordem na transação (evita deadlock entre checkouts concorrentes) e padronizar a assinatura do carrinho.
    const itensOrdenadosPorId = [...itensDoCarrinho].sort(
        (itemA, itemB) => itemA.id - itemB.id
    );

    let produtosDoBanco = await prisma.produto.findMany({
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

    const obterPrecoEfetivoEmCentavos = (produto: (typeof produtosDoBanco)[number]) =>
        calcularPrecoComDesconto(produto.preco_centavos, produto.desconto_percentual);

    const subtotalEmCentavos = itensOrdenadosPorId.reduce((somaAcumulada, itemDoCarrinho) => {
        const produto = buscarProdutoDoItem(itemDoCarrinho);
        return somaAcumulada + obterPrecoEfetivoEmCentavos(produto) * itemDoCarrinho.quantidade;
    }, 0);

    let cupomAplicado: {
        id: number;
        codigo: string;
        desconto_percentual: number;
    } | null = null;
    let descontoCupomEmCentavos = 0;

    if (codigoCupomInformado !== undefined && codigoCupomInformado !== "") {
        if (
            typeof codigoCupomInformado !== "string" ||
            !codigoCupomEhValido(codigoCupomInformado)
        ) {
            return { erro: "CUPOM_INVALIDO" };
        }

        const codigoCupomLimpo = normalizarCodigoCupom(codigoCupomInformado);
        const cupomDoBanco = await prisma.cupom.findUnique({
            where: { codigo: codigoCupomLimpo },
            select: {
                id: true,
                codigo: true,
                desconto_percentual: true,
                valor_minimo_centavos: true,
                valido_ate: true,
                ativo: true,
            },
        });

        if (!cupomDoBanco || !cupomDoBanco.ativo) {
            return { erro: "CUPOM_INVALIDO" };
        }

        if (cupomEstaExpirado(cupomDoBanco.valido_ate)) {
            return { erro: "CUPOM_EXPIRADO" };
        }

        if (subtotalEmCentavos < cupomDoBanco.valor_minimo_centavos) {
            return { erro: "CUPOM_VALOR_MINIMO" };
        }

        cupomAplicado = {
            id: cupomDoBanco.id,
            codigo: cupomDoBanco.codigo,
            desconto_percentual: cupomDoBanco.desconto_percentual,
        };
        descontoCupomEmCentavos = calcularDescontoCupomEmCentavos(
            subtotalEmCentavos,
            cupomDoBanco.desconto_percentual
        );
    }

    const subtotalComCupomEmCentavos = subtotalEmCentavos - descontoCupomEmCentavos;
    const freteEmCentavos = calcularFreteEmCentavos(
        subtotalComCupomEmCentavos,
        dadosFrete.freteBaseCentavos
    );
    const totalEmCentavos = subtotalComCupomEmCentavos + freteEmCentavos;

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
            desconto_cupom_centavos: descontoCupomEmCentavos,
            cupom_id: cupomAplicado?.id ?? null,
            cep_entrega: dadosFrete.cep,
        },
        include: { itens_pedido: true },
        orderBy: { id: "desc" },
        take: 5,
    });

    let algumaReservaExpiradaFoiLiberada = false;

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
                algumaReservaExpiradaFoiLiberada = true;
                updateTag("produtos");
                updateTag("produto");
            }
        }
    }

    // Garante 1 uso por cliente; se o cupom estiver preso em pendente expirado de outro carrinho, libera antes.
    if (cupomAplicado) {
        const pedidoComMesmoCupom = await prisma.pedido.findFirst({
            where: {
                usuario_id: usuarioDoBanco.id,
                cupom_id: cupomAplicado.id,
                status: { in: ["PAGO", "PENDENTE"] },
            },
            select: { id: true, status: true, stripe_sessao_id: true },
        });

        if (pedidoComMesmoCupom) {
            let cupomFoiLiberado = false;

            if (
                pedidoComMesmoCupom.status === "PENDENTE" &&
                pedidoComMesmoCupom.stripe_sessao_id
            ) {
                const sessaoDoCupom = await stripe.checkout.sessions.retrieve(
                    pedidoComMesmoCupom.stripe_sessao_id
                );

                if (sessaoDoCupom.status === "expired") {
                    const estoqueFoiDevolvido = await cancelarReservaDoPedido(
                        pedidoComMesmoCupom.stripe_sessao_id
                    );

                    if (estoqueFoiDevolvido) {
                        algumaReservaExpiradaFoiLiberada = true;
                        updateTag("produtos");
                        updateTag("produto");
                    }
                    cupomFoiLiberado = true;
                } else if (
                    sessaoDoCupom.status === "complete" &&
                    sessaoDoCupom.payment_status === "paid"
                ) {
                    await confirmarPagamentoDoPedido(pedidoComMesmoCupom.stripe_sessao_id);
                }
            }

            if (!cupomFoiLiberado) {
                return { erro: "CUPOM_JA_UTILIZADO" };
            }
        }
    }

    // Se alguma reserva expirada acabou de devolver estoque, recarrega antes de validar disponibilidade
    if (algumaReservaExpiradaFoiLiberada) {
        produtosDoBanco = await prisma.produto.findMany({
            where: {
                id: { in: itensOrdenadosPorId.map((itemDoCarrinho) => itemDoCarrinho.id) },
                ativo: true,
            },
            select: { id: true, nome: true, preco_centavos: true, desconto_percentual: true, estoque: true },
        });

        if (produtosDoBanco.length !== itensOrdenadosPorId.length) {
            return { erro: "PRODUTO_INDISPONIVEL" };
        }
    }

    for (const itemDoCarrinho of itensOrdenadosPorId) {
        const produto = buscarProdutoDoItem(itemDoCarrinho);
        if (produto.estoque < itemDoCarrinho.quantidade) {
            return { erro: "ESTOQUE", produto: produto.nome };
        }
    }

    // Chave de idempotência + expires_at alinhados numa janela curta (10s):
    // cliques duplos na mesma janela reutilizam a sessão sem conflito de parâmetros,
    // e novas tentativas após rollback não ficam travadas por 24h no Stripe.
    const ultimoPedidoDoUsuario = await prisma.pedido.findFirst({
        where: { usuario_id: usuarioDoBanco.id },
        orderBy: { id: "desc" },
        select: { id: true },
    });

    const JANELA_IDEMPOTENCIA_EM_SEGUNDOS = 10;
    const MINUTOS_PARA_EXPIRAR_SESSAO = 32; // O Stripe exige no mínimo 30
    const janelaDeIdempotencia = Math.floor(
        Date.now() / (JANELA_IDEMPOTENCIA_EM_SEGUNDOS * 1000)
    );
    const expiraEm =
        janelaDeIdempotencia * JANELA_IDEMPOTENCIA_EM_SEGUNDOS +
        MINUTOS_PARA_EXPIRAR_SESSAO * 60;

    const chaveDeIdempotencia = createHash("sha256")
        .update(
            [
                usuarioDoBanco.id,
                ultimoPedidoDoUsuario?.id ?? 0,
                janelaDeIdempotencia,
                totalEmCentavos,
                freteEmCentavos,
                descontoCupomEmCentavos,
                cupomAplicado?.codigo ?? "",
                dadosFrete.cep,
                assinaturaDoCarrinho,
            ].join("|")
        )
        .digest("hex");

    let descontosStripe: { coupon: string }[] | undefined;
    if (cupomAplicado && descontoCupomEmCentavos > 0) {
        const cupomStripe = await stripe.coupons.create(
            {
                amount_off: descontoCupomEmCentavos,
                currency: "brl",
                duration: "once",
                name: `Cupom ${cupomAplicado.codigo} (${cupomAplicado.desconto_percentual}%)`,
            },
            { idempotencyKey: `cupom-${chaveDeIdempotencia}` }
        );
        descontosStripe = [{ coupon: cupomStripe.id }];
    }

    const descricaoFreteStripe =
        freteEmCentavos === 0
            ? `Frete grátis (${dadosFrete.cidade} - ${dadosFrete.uf})`
            : `Frete ${dadosFrete.regiao} (${dadosFrete.cidade} - ${dadosFrete.uf}) — ${dadosFrete.prazoTexto}`;

    const sessaoDeCheckout = await stripe.checkout.sessions.create(
        {
            mode: "payment",
            // Somente cartão: não existe tratamento para pagamentos assíncronos (Pix, boleto).
            allowed_payment_method_types: ["card"],
            expires_at: expiraEm,
            ...(descontosStripe ? { discounts: descontosStripe } : {}),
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
                    desconto_cupom_centavos: descontoCupomEmCentavos,
                    cupom_id: cupomAplicado?.id ?? null,
                    codigo_cupom: cupomAplicado?.codigo ?? null,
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

        // Se existe pedido para esta sessão, ela é legítima (ex.: clique duplo) e não pode ser expirada
        const pedidoDessaSessao = await prisma.pedido
            .findUnique({
                where: { stripe_sessao_id: sessaoDeCheckout.id },
                select: { id: true },
            })
            .catch(() => null);
        if (pedidoDessaSessao) {
            return { url: urlDePagamento };
        }

        await stripe.checkout.sessions
            .expire(sessaoDeCheckout.id)
            .catch((erroExpirar) => {
                console.error("Erro ao expirar sessão órfã no Stripe:", erroExpirar);
            });

        // Descartada duplicidade de stripe_sessao_id acima, P2002 vem do índice único parcial uq_pedido_usuario_cupom_ativo em corridas simultâneas.
        if (codigoDoErroPrisma === "P2002" && cupomAplicado) {
            return { erro: "CUPOM_JA_UTILIZADO" };
        }

        if (erroAoReservarEstoque instanceof SemEstoqueError) {
            return { erro: "ESTOQUE", produto: erroAoReservarEstoque.nomeDoProduto };
        }

        console.error("Erro ao reservar estoque e criar pedido:", erroAoReservarEstoque);
        return { erro: "GENERICO" };
    }

    updateTag("produtos");
    updateTag("produto");

    return { url: urlDePagamento };
    } catch (erroInesperado) {
        console.error("Erro inesperado ao criar pedido:", erroInesperado);
        return { erro: "GENERICO" };
    }
}