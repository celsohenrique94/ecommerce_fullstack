"use client";

import { useState } from "react";
import Link from "next/link";

import { AcoesDoPedido } from "@/components/AcoesDoPedido";
import { BotaoCarregarMais } from "@/components/BotaoCarregarMais";
import { TituloSecao } from "@/components/TituloSecao";
import { INFORMACOES_STATUS_ENTREGA, validarStatusEntrega } from "@/lib/utils/entrega";
import { formatarData, formatarValor } from "@/lib/utils/formatar";

const PEDIDOS_POR_PAGINA = 10;

interface InformacoesStatusPedido {
    rotulo: string;
    classesStatus: string;
    descricaoPagamento: string;
}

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

export interface ItemPedidoClienteSerializado {
    produtoId: number;
    nomeProduto: string;
    quantidade: number;
    precoUnidadeCentavos: number;
}

export interface PedidoClienteSerializado {
    id: number;
    status: string;
    statusEntrega: string;
    totalCentavos: number;
    freteCentavos: number;
    descontoCupomCentavos: number;
    codigoCupom: string | null;
    cidadeEntrega: string | null;
    ufEntrega: string | null;
    criadoEmIso: string;
    itens: ItemPedidoClienteSerializado[];
}

interface ListaPedidosClienteProps {
    pedidos: PedidoClienteSerializado[];
}

export function ListaPedidosCliente({ pedidos }: ListaPedidosClienteProps) {
    const [quantidadeVisivel, setQuantidadeVisivel] = useState(PEDIDOS_POR_PAGINA);
    const pedidosVisiveis = pedidos.slice(0, quantidadeVisivel);

    return (
        <>
            <TituloSecao className="justify-between">
                <span>Meus Pedidos</span>
                <span className="text-[0.8rem] font-normal text-texto-suave">
                    {pedidos.length} {pedidos.length === 1 ? "pedido" : "pedidos"}
                </span>
            </TituloSecao>

            {pedidos.length === 0 && (
                <p className="text-[0.95rem] text-texto-suave">
                    Você ainda não fez nenhum pedido.{" "}
                    <Link
                        href="/produto"
                        className="font-semibold text-botao-destaque no-underline hover:underline"
                    >
                        Ver produtos
                    </Link>
                </p>
            )}

            <div className="flex flex-col gap-4">
                {pedidosVisiveis.map((pedido) => {
                    const informacoesStatus = INFORMACOES_POR_STATUS[pedido.status] ?? {
                        rotulo: pedido.status,
                        classesStatus: "text-[#854d0e]",
                        descricaoPagamento: "",
                    };

                    const informacoesEntrega =
                        pedido.status === "PAGO" && validarStatusEntrega(pedido.statusEntrega)
                            ? INFORMACOES_STATUS_ENTREGA[pedido.statusEntrega]
                            : null;

                    return (
                        <article
                            key={pedido.id}
                            className="p-4 border border-item-menu/60 rounded-xl [transition:box-shadow_0.2s,border-color_0.2s] hover:border-item-menu hover:shadow-[0_6px_18px_rgba(59,35,20,0.08)]"
                        >
                            <header className="flex flex-wrap justify-between items-center gap-3 mb-3 pb-3 [border-bottom:var(--bordaPadrao)]">
                                <div>
                                    <div className="font-bold text-texto-item">
                                        Pedido #{pedido.id}
                                    </div>
                                    <div className="text-[0.8rem] text-texto-suave">
                                        {formatarData(new Date(pedido.criadoEmIso))}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`px-3 py-1 text-[0.75rem] font-semibold ${informacoesStatus.classesStatus} bg-fundo-pagina rounded-full`}
                                    >
                                        {informacoesStatus.rotulo}
                                    </span>
                                    {informacoesEntrega && (
                                        <span
                                            className={`px-3 py-1 text-[0.75rem] font-semibold ${informacoesEntrega.classesBadge} rounded-full`}
                                        >
                                            {informacoesEntrega.rotulo}
                                        </span>
                                    )}
                                </div>
                            </header>

                            {pedido.itens.map((itemPedido) => (
                                <div
                                    key={itemPedido.produtoId}
                                    className="flex items-center gap-3 py-2.5 [border-bottom:var(--bordaPadrao)] last:border-b-0"
                                >
                                    <div className="flex-1">
                                        <div className="text-[0.85rem] font-semibold text-texto-item">
                                            {itemPedido.nomeProduto}
                                        </div>
                                        <div className="mt-0.5 text-[0.75rem] text-texto-item">
                                            Qtd: {itemPedido.quantidade}
                                        </div>
                                    </div>
                                    <div className="text-[0.85rem] font-bold text-texto-item">
                                        {formatarValor(
                                            (itemPedido.precoUnidadeCentavos *
                                                itemPedido.quantidade) /
                                                100
                                        )}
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
                                    {pedido.cidadeEntrega && pedido.ufEntrega && (
                                        <div className="mt-0.5 text-[0.8rem] text-texto-suave">
                                            Entrega: {pedido.cidadeEntrega} - {pedido.ufEntrega} ·
                                            Frete:{" "}
                                            {pedido.freteCentavos === 0
                                                ? "Grátis"
                                                : formatarValor(pedido.freteCentavos / 100)}
                                        </div>
                                    )}
                                    {pedido.codigoCupom && pedido.descontoCupomCentavos > 0 && (
                                        <div className="mt-0.5 text-[0.8rem] font-semibold text-[#166534]">
                                            Cupom {pedido.codigoCupom}: -
                                            {formatarValor(pedido.descontoCupomCentavos / 100)}
                                        </div>
                                    )}
                                    <div className="font-bold text-texto-item">
                                        Total: {formatarValor(pedido.totalCentavos / 100)}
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

            <BotaoCarregarMais
                exibidos={pedidosVisiveis.length}
                total={pedidos.length}
                rotuloSingular="pedido"
                rotuloPlural="pedidos"
                aoCarregarMais={() =>
                    setQuantidadeVisivel((atual) => atual + PEDIDOS_POR_PAGINA)
                }
            />
        </>
    );
}
