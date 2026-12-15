"use server"

import { createHash } from "node:crypto";

import { auth } from "@clerk/nextjs/server";
import { updateTag } from "next/cache";

import { confirmarPagamentoDoPedido, liberarReservaEInvalidarCache } from "@/lib/pedidos/reserva-de-estoque";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
    calcularDescontoCupomEmCentavos,
    codigoCupomValido,
    cupomEstaExpirado,
    normalizarCodigoCupom,
} from "@/lib/utils/cupom";
import { calcularFreteEmCentavos } from "@/lib/utils/frete";
import { calcularPrecoComDesconto } from "@/lib/utils/preco";

import { consultarFretePorCep, type DadosFreteConsultado } from "./frete";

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

type ErroDoPedido = Extract<ResultadoDoPedido, { erro: string }>;

interface ItemDoPedido extends ItemDoCarrinho {
    nome: string;
    precoEmCentavos: number;
    estoque: number;
}

interface CupomAplicado {
    id: number;
    codigo: string;
    desconto_percentual: number;
}

interface DadosDoPedido {
    idDoUsuario: number;
    itens: ItemDoPedido[];
    cupom: CupomAplicado | null;
    descontoCupomEmCentavos: number;
    freteEmCentavos: number;
    totalEmCentavos: number;
    entrega: DadosFreteConsultado;
}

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

        if (!itensDoCarrinhoValidos(itensDoCarrinho)) return { erro: "GENERICO" };

        const resultadoFrete = await consultarFretePorCep(cepInformado);
        if (!resultadoFrete.sucesso) {
            return {
                erro:
                    resultadoFrete.codigo === "INDISPONIVEL"
                        ? "FRETE_INDISPONIVEL"
                        : resultadoFrete.codigo,
            };
        }
        const entrega = resultadoFrete.dados;

        // Ordena por id para adquirir locks na mesma ordem na transação (evita deadlock entre checkouts concorrentes) e padronizar a assinatura do carrinho.
        const itensOrdenadosPorId = [...itensDoCarrinho].sort(
            (itemA, itemB) => itemA.id - itemB.id
        );

        const itens = await buscarItensDoPedido(itensOrdenadosPorId);
        if (!itens) return { erro: "PRODUTO_INDISPONIVEL" };

        const subtotalEmCentavos = itens.reduce(
            (somaAcumulada, item) => somaAcumulada + item.precoEmCentavos * item.quantidade,
            0
        );

        let cupom: CupomAplicado | null = null;
        if (codigoCupomInformado !== undefined && codigoCupomInformado !== "") {
            const resultadoCupom = await validarCupom(codigoCupomInformado, subtotalEmCentavos);
            if ("erro" in resultadoCupom) return resultadoCupom;
            cupom = resultadoCupom;
        }

        const descontoCupomEmCentavos = cupom
            ? calcularDescontoCupomEmCentavos(subtotalEmCentavos, cupom.desconto_percentual)
            : 0;
        const subtotalComCupomEmCentavos = subtotalEmCentavos - descontoCupomEmCentavos;
        const freteEmCentavos = calcularFreteEmCentavos(
            subtotalComCupomEmCentavos,
            entrega.freteBaseCentavos
        );

        const dadosDoPedido: DadosDoPedido = {
            idDoUsuario: usuarioDoBanco.id,
            itens,
            cupom,
            descontoCupomEmCentavos,
            freteEmCentavos,
            totalEmCentavos: subtotalComCupomEmCentavos + freteEmCentavos,
            entrega,
        };

        const pendente = await verificarPedidoPendenteIgual(dadosDoPedido);
        if (pendente.resultado) return pendente.resultado;

        let reservaFoiLiberada = pendente.reservaFoiLiberada;

        if (cupom) {
            const usoDoCupom = await verificarUsoAnteriorDoCupom(usuarioDoBanco.id, cupom.id);
            if (!usoDoCupom.cupomDisponivel) return { erro: "CUPOM_JA_UTILIZADO" };

            reservaFoiLiberada ||= usoDoCupom.reservaFoiLiberada;
        }

        // Se alguma reserva expirada acabou de devolver estoque, recarrega antes de validar disponibilidade
        if (reservaFoiLiberada) {
            const itensAtualizados = await buscarItensDoPedido(itensOrdenadosPorId);
            if (!itensAtualizados) return { erro: "PRODUTO_INDISPONIVEL" };

            dadosDoPedido.itens = itensAtualizados;
        }

        const itemSemEstoque = dadosDoPedido.itens.find((item) => item.estoque < item.quantidade);
        if (itemSemEstoque) return { erro: "ESTOQUE", produto: itemSemEstoque.nome };

        const sessaoDeCheckout = await criarSessaoDePagamento(dadosDoPedido);
        if (!sessaoDeCheckout.url) return { erro: "GENERICO" };

        const erroAoGravar = await reservarEstoqueEGravarPedido(dadosDoPedido, sessaoDeCheckout.id);
        if (erroAoGravar) return erroAoGravar;

        return { url: sessaoDeCheckout.url };
    } catch (erroInesperado) {
        console.error("Erro inesperado ao criar pedido:", erroInesperado);
        return { erro: "GENERICO" };
    }
}

function itensDoCarrinhoValidos(itensDoCarrinho: ItemDoCarrinho[]): boolean {
    if (!Array.isArray(itensDoCarrinho) || itensDoCarrinho.length === 0) return false;

    const idsInformados = new Set<number>();
    for (const itemDoCarrinho of itensDoCarrinho) {
        const itemValido =
            Number.isInteger(itemDoCarrinho.id) &&
            itemDoCarrinho.id > 0 &&
            Number.isInteger(itemDoCarrinho.quantidade) &&
            itemDoCarrinho.quantidade > 0 &&
            !idsInformados.has(itemDoCarrinho.id);

        if (!itemValido) return false;

        idsInformados.add(itemDoCarrinho.id);
    }

    return true;
}

/** @returns `null` quando algum produto do carrinho não existe ou está inativo. */
async function buscarItensDoPedido(
    itensDoCarrinho: ItemDoCarrinho[]
): Promise<ItemDoPedido[] | null> {
    const produtosDoBanco = await prisma.produto.findMany({
        where: {
            id: { in: itensDoCarrinho.map((itemDoCarrinho) => itemDoCarrinho.id) },
            ativo: true,
        },
        select: { id: true, nome: true, preco_centavos: true, desconto_percentual: true, estoque: true },
    });

    if (produtosDoBanco.length !== itensDoCarrinho.length) return null;

    return itensDoCarrinho.map(({ id, quantidade }) => {
        const produto = produtosDoBanco.find((produtoDoBanco) => produtoDoBanco.id === id)!;
        return {
            id,
            quantidade,
            nome: produto.nome,
            precoEmCentavos: calcularPrecoComDesconto(
                produto.preco_centavos,
                produto.desconto_percentual
            ),
            estoque: produto.estoque,
        };
    });
}

async function validarCupom(
    codigoInformado: string,
    subtotalEmCentavos: number
): Promise<CupomAplicado | ErroDoPedido> {
    if (typeof codigoInformado !== "string" || !codigoCupomValido(codigoInformado)) {
        return { erro: "CUPOM_INVALIDO" };
    }

    const cupomDoBanco = await prisma.cupom.findUnique({
        where: { codigo: normalizarCodigoCupom(codigoInformado) },
        select: {
            id: true,
            codigo: true,
            desconto_percentual: true,
            valor_minimo_centavos: true,
            valido_ate: true,
            ativo: true,
        },
    });

    if (!cupomDoBanco || !cupomDoBanco.ativo) return { erro: "CUPOM_INVALIDO" };
    if (cupomEstaExpirado(cupomDoBanco.valido_ate)) return { erro: "CUPOM_EXPIRADO" };
    if (subtotalEmCentavos < cupomDoBanco.valor_minimo_centavos) {
        return { erro: "CUPOM_VALOR_MINIMO" };
    }

    return {
        id: cupomDoBanco.id,
        codigo: cupomDoBanco.codigo,
        desconto_percentual: cupomDoBanco.desconto_percentual,
    };
}

function montarAssinatura(itensOrdenados: ItemDoCarrinho[]): string {
    return itensOrdenados.map(({ id, quantidade }) => `${id}x${quantidade}`).join(",");
}

/**
 * Procura pedido pendente idêntico, para não abrir uma segunda cobrança.
 *
 * @returns `resultado` quando a compra termina aqui: link ainda aberto ou pedido já pago.
 */
async function verificarPedidoPendenteIgual(
    dadosDoPedido: DadosDoPedido
): Promise<{ resultado?: ResultadoDoPedido; reservaFoiLiberada: boolean }> {
    const pedidosPendentesDoUsuario = await prisma.pedido.findMany({
        where: {
            usuario_id: dadosDoPedido.idDoUsuario,
            status: "PENDENTE",
            total_centavos: dadosDoPedido.totalEmCentavos,
            frete_centavos: dadosDoPedido.freteEmCentavos,
            desconto_cupom_centavos: dadosDoPedido.descontoCupomEmCentavos,
            cupom_id: dadosDoPedido.cupom?.id ?? null,
            cep_entrega: dadosDoPedido.entrega.cep,
        },
        include: { itens_pedido: true },
        orderBy: { id: "desc" },
        take: 5,
    });

    const assinaturaDoCarrinho = montarAssinatura(dadosDoPedido.itens);
    let reservaFoiLiberada = false;

    for (const pedidoPendente of pedidosPendentesDoUsuario) {
        const assinaturaDoPedidoPendente = montarAssinatura(
            pedidoPendente.itens_pedido
                .map(({ produto_id, quantidade }) => ({ id: produto_id, quantidade }))
                .sort((itemA, itemB) => itemA.id - itemB.id)
        );

        if (assinaturaDoPedidoPendente !== assinaturaDoCarrinho) continue;

        const sessaoJaExistente = await stripe.checkout.sessions.retrieve(
            pedidoPendente.stripe_sessao_id
        );

        if (sessaoJaExistente.status === "open" && sessaoJaExistente.url) {
            return { resultado: { url: sessaoJaExistente.url }, reservaFoiLiberada };
        }

        // Pagamento concluído sem o webhook ter chegado: confirma para não cobrar de novo.
        if (
            sessaoJaExistente.status === "complete" &&
            sessaoJaExistente.payment_status === "paid"
        ) {
            await confirmarPagamentoDoPedido(pedidoPendente.stripe_sessao_id);
            return { resultado: { erro: "PAGO" }, reservaFoiLiberada };
        }

        // Sessão expirada sem webhook: devolve a reserva antes de criar outro pedido.
        if (sessaoJaExistente.status === "expired") {
            const estoqueFoiDevolvido = await liberarReservaEInvalidarCache(
                pedidoPendente.stripe_sessao_id
            );
            reservaFoiLiberada ||= estoqueFoiDevolvido;
        }
    }

    return { reservaFoiLiberada };
}

// Garante 1 uso por cliente; se o cupom estiver preso em pendente expirado de outro carrinho, libera antes.
async function verificarUsoAnteriorDoCupom(
    idDoUsuario: number,
    idDoCupom: number
): Promise<{ cupomDisponivel: boolean; reservaFoiLiberada: boolean }> {
    const pedidoComMesmoCupom = await prisma.pedido.findFirst({
        where: {
            usuario_id: idDoUsuario,
            cupom_id: idDoCupom,
            status: { in: ["PAGO", "PENDENTE"] },
        },
        select: { id: true, status: true, stripe_sessao_id: true },
    });

    if (!pedidoComMesmoCupom) return { cupomDisponivel: true, reservaFoiLiberada: false };

    if (pedidoComMesmoCupom.status === "PENDENTE" && pedidoComMesmoCupom.stripe_sessao_id) {
        const sessaoDoCupom = await stripe.checkout.sessions.retrieve(
            pedidoComMesmoCupom.stripe_sessao_id
        );

        if (sessaoDoCupom.status === "expired") {
            const estoqueFoiDevolvido = await liberarReservaEInvalidarCache(
                pedidoComMesmoCupom.stripe_sessao_id
            );
            return { cupomDisponivel: true, reservaFoiLiberada: estoqueFoiDevolvido };
        }

        if (sessaoDoCupom.status === "complete" && sessaoDoCupom.payment_status === "paid") {
            await confirmarPagamentoDoPedido(pedidoComMesmoCupom.stripe_sessao_id);
        }
    }

    return { cupomDisponivel: false, reservaFoiLiberada: false };
}

async function criarSessaoDePagamento(dadosDoPedido: DadosDoPedido) {
    const { idDoUsuario, itens, cupom, descontoCupomEmCentavos, freteEmCentavos, entrega } =
        dadosDoPedido;

    // Chave de idempotência + expires_at alinhados numa janela curta (10s):
    // cliques duplos na mesma janela reutilizam a sessão sem conflito de parâmetros,
    // e novas tentativas após rollback não ficam travadas por 24h no Stripe.
    const ultimoPedidoDoUsuario = await prisma.pedido.findFirst({
        where: { usuario_id: idDoUsuario },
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
                idDoUsuario,
                ultimoPedidoDoUsuario?.id ?? 0,
                janelaDeIdempotencia,
                dadosDoPedido.totalEmCentavos,
                freteEmCentavos,
                descontoCupomEmCentavos,
                cupom?.codigo ?? "",
                entrega.cep,
                montarAssinatura(itens),
            ].join("|")
        )
        .digest("hex");

    let descontosStripe: { coupon: string }[] | undefined;
    if (cupom && descontoCupomEmCentavos > 0) {
        const cupomStripe = await stripe.coupons.create(
            {
                amount_off: descontoCupomEmCentavos,
                currency: "brl",
                duration: "once",
                name: `Cupom ${cupom.codigo} (${cupom.desconto_percentual}%)`,
            },
            { idempotencyKey: `cupom-${chaveDeIdempotencia}` }
        );
        descontosStripe = [{ coupon: cupomStripe.id }];
    }

    const descricaoFreteStripe =
        freteEmCentavos === 0
            ? `Frete grátis (${entrega.cidade} - ${entrega.uf})`
            : `Frete ${entrega.regiao} (${entrega.cidade} - ${entrega.uf}) — ${entrega.prazoTexto}`;

    return stripe.checkout.sessions.create(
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
            line_items: itens.map((item) => ({
                quantity: item.quantidade,
                price_data: {
                    currency: "brl",
                    unit_amount: item.precoEmCentavos,
                    product_data: { name: item.nome },
                },
            })),
            success_url: `${process.env.NEXT_PUBLIC_URL}/pagamento-finalizado?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_URL}/carrinho`,
        },
        { idempotencyKey: chaveDeIdempotencia }
    );
}

/** @returns `null` quando o pedido está gravado e o link de pagamento pode ser entregue. */
async function reservarEstoqueEGravarPedido(
    dadosDoPedido: DadosDoPedido,
    stripeSessaoId: string
): Promise<ErroDoPedido | null> {
    const { itens, cupom, entrega } = dadosDoPedido;

    try {
        await prisma.$transaction(async (transacao) => {
            for (const item of itens) {
                // Verifica e baixa o estoque em uma única operação atômica
                const resultadoDaBaixa = await transacao.produto.updateMany({
                    where: {
                        id: item.id,
                        estoque: { gte: item.quantidade },
                    },
                    data: { estoque: { decrement: item.quantidade } },
                });

                if (resultadoDaBaixa.count === 0) {
                    throw new SemEstoqueError(item.nome);
                }
            }

            await transacao.pedido.create({
                data: {
                    usuario_id: dadosDoPedido.idDoUsuario,
                    total_centavos: dadosDoPedido.totalEmCentavos,
                    frete_centavos: dadosDoPedido.freteEmCentavos,
                    desconto_cupom_centavos: dadosDoPedido.descontoCupomEmCentavos,
                    cupom_id: cupom?.id ?? null,
                    codigo_cupom: cupom?.codigo ?? null,
                    cep_entrega: entrega.cep,
                    cidade_entrega: entrega.cidade,
                    uf_entrega: entrega.uf,
                    stripe_sessao_id: stripeSessaoId,
                    itens_pedido: {
                        create: itens.map((item) => ({
                            produto_id: item.id,
                            quantidade: item.quantidade,
                            preco_unidade: item.precoEmCentavos,
                        })),
                    },
                },
            });
        });
    } catch (erroAoReservarEstoque) {
        const codigoDoErroPrisma = (erroAoReservarEstoque as { code?: string }).code;

        // Se existe pedido para esta sessão, ela é legítima (ex.: clique duplo)
        const pedidoDessaSessao = await prisma.pedido
            .findUnique({
                where: { stripe_sessao_id: stripeSessaoId },
                select: { id: true },
            })
            .catch(() => null);
        if (pedidoDessaSessao) return null;

        // A sessão não é expirada aqui: uma nova tentativa na mesma janela de idempotência recebe
        // esta mesma sessão do Stripe. O cliente não recebeu o link e, sem uso, ela expira sozinha.

        // Descartada duplicidade de stripe_sessao_id acima, P2002 vem do índice único parcial uq_pedido_usuario_cupom_ativo em corridas simultâneas.
        if (codigoDoErroPrisma === "P2002" && cupom) {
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

    return null;
}