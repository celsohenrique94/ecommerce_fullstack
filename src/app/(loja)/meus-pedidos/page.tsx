import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@clerk/nextjs/server";

import { AcoesDoPedido } from "@/components/AcoesDoPedido";
import { AvisoDeErro } from "@/components/AvisoDeErro";
import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import { prisma } from "@/lib/prisma";

import { INFORMACOES_STATUS_ENTREGA, validarStatusEntrega } from "@/lib/utils/entrega";
import { formatarData, formatarValor } from "@/lib/utils/formatar";

import { SkeletonMeusPedidos } from "./_components/SkeletonMeusPedidos";

interface InformacoesStatusPedido {
    rotulo: string;
    classesStatus: string;
    descricaoPagamento: string;
};

const INFORMACOES_POR_STATUS: Record<string, InformacoesStatusPedido> = {
    PENDENTE: {
        rotulo: "Aguardando pagamento",
        classesStatus: "text-[#854d0e]",
        descricaoPagamento: "Pague antes que o prazo expire",
    },
    PAGO: {
        rotulo: "Pago",
        classesStatus: "text-[#166534]",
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
            <PaginaConteudo>
                <PainelCartao>
                    <Suspense fallback={<SkeletonMeusPedidos />}>
                        <ListaDePedidos />
                    </Suspense>
                </PainelCartao>
            </PaginaConteudo>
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
    }).catch((erro) => {
        console.error("Erro ao carregar os pedidos do usuário:", erro);
        return null;
    });

    if (pedidosDoUsuario === null) {
        return <AvisoDeErro mensagem="Não foi possível carregar seus pedidos agora." />;
    }

    return (
        <>
            <TituloSecao className="justify-between">
                <span>Meus Pedidos</span>
                <span className="text-[0.8rem] font-normal text-texto-suave">
                    {pedidosDoUsuario.length} {pedidosDoUsuario.length === 1 ? "pedido" : "pedidos"}
                </span>
            </TituloSecao>

            {pedidosDoUsuario.length === 0 && (
                <p>
                    Você ainda não fez nenhum pedido. <Link href="/">Ver produtos</Link>
                </p>
            )}

            <div className="flex flex-col gap-4">
                {pedidosDoUsuario.map((pedido) => {
                    const informacoesStatus = INFORMACOES_POR_STATUS[pedido.status] ?? {
                        rotulo: pedido.status,
                        classesStatus: "text-[#854d0e]",
                        descricaoPagamento: "",
                    };

                    const informacoesEntrega =
                        pedido.status === "PAGO" && validarStatusEntrega(pedido.status_entrega)
                            ? INFORMACOES_STATUS_ENTREGA[pedido.status_entrega]
                            : null;

                    return (
                        <article key={pedido.id} className="p-4 border border-item-menu/60 rounded-xl [transition:box-shadow_0.2s,border-color_0.2s] hover:border-item-menu hover:shadow-[0_6px_18px_rgba(59,35,20,0.08)]">
                            <header className="flex flex-wrap justify-between items-center gap-3 mb-3 pb-3 [border-bottom:var(--bordaPadrao)]">
                                <div>
                                    <div className="font-bold text-texto-item">Pedido #{pedido.id}</div>
                                    <div className="text-[0.8rem] text-texto-suave">
                                        {formatarData(pedido.criado_em)}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={`px-3 py-1 text-[0.75rem] font-semibold ${informacoesStatus.classesStatus} bg-fundo-pagina rounded-full`}>
                                        {informacoesStatus.rotulo}
                                    </span>
                                    {informacoesEntrega && (
                                        <span className={`px-3 py-1 text-[0.75rem] font-semibold ${informacoesEntrega.classesBadge} rounded-full`}>
                                            {informacoesEntrega.rotulo}
                                        </span>
                                    )}
                                </div>
                            </header>

                            {pedido.itens_pedido.map((itemPedido) => (
                                <div key={itemPedido.produto_id} className="flex items-center gap-3 py-2.5 [border-bottom:var(--bordaPadrao)] last:border-b-0">
                                    <div className="flex-1">
                                        <div className="text-[0.85rem] font-semibold text-texto-item">{itemPedido.produto.nome}</div>
                                        <div className="mt-0.5 text-[0.75rem] text-texto-item">
                                            Qtd: {itemPedido.quantidade}
                                        </div>
                                    </div>
                                    <div className="text-[0.85rem] font-bold text-texto-item">
                                        {formatarValor((itemPedido.preco_unidade * itemPedido.quantidade) / 100)}
                                    </div>
                                </div>
                            ))}

                            <footer className="flex justify-between items-center gap-3 mt-3 pt-3 [border-top:var(--bordaPadrao)] [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:items-stretch">
                                <div>
                                    <div className="text-[0.8rem] text-texto-suave">
                                        {informacoesEntrega
                                            ? informacoesEntrega.descricao
                                            : informacoesStatus.descricaoPagamento}
                                    </div>
                                    {pedido.cidade_entrega && pedido.uf_entrega && (
                                        <div className="mt-0.5 text-[0.8rem] text-texto-suave">
                                            Entrega: {pedido.cidade_entrega} - {pedido.uf_entrega} · Frete:{" "}
                                            {pedido.frete_centavos === 0
                                                ? "Grátis"
                                                : formatarValor(pedido.frete_centavos / 100)}
                                        </div>
                                    )}
                                    {pedido.codigo_cupom && pedido.desconto_cupom_centavos > 0 && (
                                        <div className="mt-0.5 text-[0.8rem] font-semibold text-[#166534]">
                                            Cupom {pedido.codigo_cupom}: -
                                            {formatarValor(pedido.desconto_cupom_centavos / 100)}
                                        </div>
                                    )}
                                    <div className="font-bold text-texto-item">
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