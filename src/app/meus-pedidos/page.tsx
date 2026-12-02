import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@clerk/nextjs/server";

import { AcoesDoPedido } from "@/components/AcoesDoPedido";
import { prisma } from "@/lib/prisma";

import { formatarData, formatarValor } from "@/lib/utils/formatar";

import "./meus-pedidos.css";

interface InformacoesStatusPedido {
    rotulo: string;
    classeCss: string;
    descricaoPagamento: string;
};

const INFORMACOES_POR_STATUS: Record<string, InformacoesStatusPedido> = {
    PENDENTE: {
        rotulo: "Aguardando pagamento",
        classeCss: "statusPendente",
        descricaoPagamento: "Pague antes que o prazo expire",
    },
    PAGO: {
        rotulo: "Pago",
        classeCss: "statusPago",
        descricaoPagamento: "Pagamento confirmado",
    },
};

const VINTE_E_QUATRO_HORAS_EM_MS = 24 * 60 * 60 * 1000;

function obterDataLimitePedidosPendentes(): Date {
    return new Date(Date.now() - VINTE_E_QUATRO_HORAS_EM_MS);
}

export default function MeusPedidos() {
    return (
        <div>
            <main className="paginaConteudo">
                <div className="painelCartao">
                    <Suspense fallback={<p>Carregando pedidos...</p>}>
                        <ListaDePedidos />
                    </Suspense>
                </div>
            </main>
        </div>
    );
}

async function ListaDePedidos() {
    await connection();

    const { userId: idUsuarioClerk } = await auth();
    if (!idUsuarioClerk) redirect("/sign-in");

    const dataLimitePedidosPendentes = obterDataLimitePedidosPendentes();

    const pedidosDoUsuario = await prisma.pedido.findMany({
        where: {
            usuario: { clerk_id: idUsuarioClerk },
            OR: [
                { status: "PAGO" },
                { status: "PENDENTE", criado_em: { gte: dataLimitePedidosPendentes } },
            ],
        },
        include: {
            itens_pedido: {
                include: { produto: { select: { nome: true } } },
                orderBy: { produto_id: "asc" },
            },
        },
        orderBy: { id: "desc" },
    });

    return (
        <>
            <h2 className="tituloSecao barraLateral">
                <span>Meus Pedidos</span>
                <span className="textoPedido">
                    {pedidosDoUsuario.length} {pedidosDoUsuario.length === 1 ? "pedido" : "pedidos"}
                </span>
            </h2>

            {pedidosDoUsuario.length === 0 && (
                <p>
                    Você ainda não fez nenhum pedido. <Link href="/">Ver produtos</Link>
                </p>
            )}

            <div className="listaPedidos">
                {pedidosDoUsuario.map((pedido) => {
                    const informacoesStatus = INFORMACOES_POR_STATUS[pedido.status] ?? {
                        rotulo: pedido.status,
                        classeCss: "statusPendente",
                        descricaoPagamento: "",
                    };

                    return (
                        <article key={pedido.id} className="cartaoPedido">
                            <header className="pedidoCabecalho">
                                <div>
                                    <div className="pedidoNumero">Pedido #{pedido.id}</div>
                                    <div className="pedidoData">
                                        {formatarData(pedido.criado_em)}
                                    </div>
                                </div>
                                <span className={`statusPedido ${informacoesStatus.classeCss}`}>
                                    {informacoesStatus.rotulo}
                                </span>
                            </header>

                            {pedido.itens_pedido.map((itemPedido) => (
                                <div key={itemPedido.produto_id} className="carrinhoDeItemPedido">
                                    <div className="informacaoItem">
                                        <div className="tituloItem">{itemPedido.produto.nome}</div>
                                        <div className="quantidadeItem">
                                            Qtd: {itemPedido.quantidade}
                                        </div>
                                    </div>
                                    <div className="precoItem">
                                        {formatarValor((itemPedido.preco_unidade * itemPedido.quantidade) / 100)}
                                    </div>
                                </div>
                            ))}

                            <footer className="pedidoRodape">
                                <div>
                                    <div className="pedidoPagamento">{informacoesStatus.descricaoPagamento}</div>
                                    <div className="pedidoTotal">
                                        Total: {formatarValor(pedido.total_centavos / 100)}
                                    </div>
                                </div>

                                {pedido.status === "PENDENTE" && (
                                    <AcoesDoPedido pedidoId={pedido.id} />
                                )}
                            </footer>
                        </article>
                    );
                })}
            </div>
        </>
    );
}