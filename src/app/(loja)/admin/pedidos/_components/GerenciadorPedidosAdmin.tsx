"use client";

import { useMemo, useState } from "react";

import { faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";

import { CLASSES_BOTAO_CADASTRO } from "@/app/(loja)/admin/_components/classes-admin";
import { Botao } from "@/components/Botao";
import { BotaoCarregarMais } from "@/components/BotaoCarregarMais";
import { atualizarStatusEntregaPedido } from "@/lib/acoes/admin-pedidos";
import type { PedidoAdminSerializado } from "@/lib/dados/admin-pedidos";
import { normalizarTextoBusca } from "@/lib/utils/busca-produtos";
import {
    INFORMACOES_STATUS_ENTREGA,
    STATUS_ENTREGA_VALIDOS,
    type StatusEntrega,
} from "@/lib/utils/entrega";
import { formatarData, formatarValor } from "@/lib/utils/formatar";
import { formatarCep } from "@/lib/utils/frete";

interface GerenciadorPedidosAdminProps {
    pedidos: PedidoAdminSerializado[];
}

type FiltroStatusPagamento = "TODOS" | "PAGO" | "PENDENTE" | "CANCELADO";
type FiltroStatusEntrega = "TODOS" | StatusEntrega;

const PEDIDOS_POR_PAGINA = 10;

const STATUS_PAGAMENTO_BADGE: Record<
    PedidoAdminSerializado["status"],
    { rotulo: string; classes: string }
> = {
    PAGO: { rotulo: "Pago", classes: "text-[#166534] bg-[#dcfce7]" },
    PENDENTE: { rotulo: "Pendente", classes: "text-[#854d0e] bg-[#fef9c3]" },
    CANCELADO: { rotulo: "Cancelado", classes: "text-[#991b1b] bg-[#fee2e2]" },
};

interface FeedbackPedido {
    tipo: "sucesso" | "erro";
    mensagem: string;
}

export function GerenciadorPedidosAdmin({ pedidos }: GerenciadorPedidosAdminProps) {
    const router = useRouter();

    const [filtroPagamento, setFiltroPagamento] = useState<FiltroStatusPagamento>("TODOS");
    const [filtroEntrega, setFiltroEntrega] = useState<FiltroStatusEntrega>("TODOS");
    const [termoBusca, setTermoBusca] = useState("");
    const [paginacao, setPaginacao] = useState({
        chave: "",
        quantidade: PEDIDOS_POR_PAGINA,
    });
    const [entregasLocais, setEntregasLocais] = useState<Record<number, StatusEntrega>>({});
    const [entregasSalvas, setEntregasSalvas] = useState<Record<number, StatusEntrega>>({});
    const [salvandoPorPedido, setSalvandoPorPedido] = useState<Record<number, boolean>>({});
    const [feedbackPorPedido, setFeedbackPorPedido] = useState<Record<number, FeedbackPedido>>({});

    const pedidosComEntregaAtualizada = useMemo(
        () =>
            pedidos.map((pedido) => ({
                ...pedido,
                statusEntrega: entregasSalvas[pedido.id] ?? pedido.statusEntrega,
            })),
        [pedidos, entregasSalvas]
    );

    const resumo = useMemo(() => {
        let totalPagos = 0;
        let faturamentoCentavos = 0;
        let aguardandoEntrega = 0;

        for (const pedido of pedidosComEntregaAtualizada) {
            if (pedido.status === "PAGO") {
                totalPagos += 1;
                faturamentoCentavos += pedido.totalCentavos;
                if (pedido.statusEntrega !== "ENTREGUE") {
                    aguardandoEntrega += 1;
                }
            }
        }

        return {
            totalPedidos: pedidosComEntregaAtualizada.length,
            totalPagos,
            faturamentoCentavos,
            aguardandoEntrega,
        };
    }, [pedidosComEntregaAtualizada]);

    const pedidosFiltrados = useMemo(() => {
        const termoNormalizado = normalizarTextoBusca(termoBusca.replace(/^#/, ""));

        return pedidosComEntregaAtualizada.filter((pedido) => {
            if (filtroPagamento !== "TODOS" && pedido.status !== filtroPagamento) {
                return false;
            }

            if (filtroEntrega !== "TODOS") {
                if (pedido.status !== "PAGO" || pedido.statusEntrega !== filtroEntrega) {
                    return false;
                }
            }

            if (!termoNormalizado) {
                return true;
            }

            const textoPesquisavel = normalizarTextoBusca(
                [
                    String(pedido.id),
                    pedido.clienteNome,
                    pedido.clienteEmail,
                    pedido.codigoCupom ?? "",
                    pedido.cidadeEntrega ?? "",
                    ...pedido.itens.map((item) => item.nomeProduto),
                ].join(" ")
            );

            return textoPesquisavel.includes(termoNormalizado);
        });
    }, [pedidosComEntregaAtualizada, filtroPagamento, filtroEntrega, termoBusca]);

    const chavePaginacao = `${termoBusca.trim()}|${filtroPagamento}|${filtroEntrega}`;
    const quantidadeVisivel =
        paginacao.chave === chavePaginacao ? paginacao.quantidade : PEDIDOS_POR_PAGINA;
    const pedidosVisiveis = pedidosFiltrados.slice(0, quantidadeVisivel);

    async function salvarEntrega(pedido: PedidoAdminSerializado) {
        const novoStatus = entregasLocais[pedido.id] ?? pedido.statusEntrega;
        if (novoStatus === pedido.statusEntrega || salvandoPorPedido[pedido.id]) return;

        setSalvandoPorPedido((anterior) => ({ ...anterior, [pedido.id]: true }));
        setFeedbackPorPedido((anterior) => {
            const copia = { ...anterior };
            delete copia[pedido.id];
            return copia;
        });

        try {
            const resultado = await atualizarStatusEntregaPedido({
                pedidoId: pedido.id,
                statusEntrega: novoStatus,
            });

            if (!resultado.sucesso) {
                setFeedbackPorPedido((anterior) => ({
                    ...anterior,
                    [pedido.id]: { tipo: "erro", mensagem: resultado.erro },
                }));
                return;
            }

            setEntregasSalvas((anterior) => ({ ...anterior, [pedido.id]: resultado.statusEntrega }));
            setFeedbackPorPedido((anterior) => ({
                ...anterior,
                [pedido.id]: {
                    tipo: "sucesso",
                    mensagem: "Status de entrega atualizado!",
                },
            }));
            router.refresh();
        } catch (erro) {
            console.error("Erro inesperado ao atualizar entrega:", erro);
            setFeedbackPorPedido((anterior) => ({
                ...anterior,
                [pedido.id]: {
                    tipo: "erro",
                    mensagem: "Não foi possível atualizar o status de entrega. Tente novamente.",
                },
            }));
        } finally {
            setSalvandoPorPedido((anterior) => ({ ...anterior, [pedido.id]: false }));
        }
    }

    return (
        <div className="flex flex-col gap-4 p-[15px]">
            {/* Resumo */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 bg-white [border:var(--bordaPadrao)] rounded-lg">
                    <p className="text-[0.75rem] text-texto-suave">Total de pedidos</p>
                    <p className="text-[1.25rem] font-bold text-texto-item">
                        {resumo.totalPedidos}
                    </p>
                </div>
                <div className="p-3 bg-white [border:var(--bordaPadrao)] rounded-lg">
                    <p className="text-[0.75rem] text-texto-suave">Pedidos pagos</p>
                    <p className="text-[1.25rem] font-bold text-[#166534]">{resumo.totalPagos}</p>
                </div>
                <div className="p-3 bg-white [border:var(--bordaPadrao)] rounded-lg">
                    <p className="text-[0.75rem] text-texto-suave">Faturamento pago</p>
                    <p className="text-[1.25rem] font-bold text-texto-item">
                        {formatarValor(resumo.faturamentoCentavos / 100)}
                    </p>
                </div>
                <div className="p-3 bg-white [border:var(--bordaPadrao)] rounded-lg">
                    <p className="text-[0.75rem] text-texto-suave">Entregas em aberto</p>
                    <p className="text-[1.25rem] font-bold text-[#9a3412]">
                        {resumo.aguardandoEntrega}
                    </p>
                </div>
            </div>

            {/* Filtros */}
            <div className="flex flex-col md:flex-row gap-2.5 p-3 bg-white [border:var(--bordaPadrao)] rounded-lg">
                <div className="relative flex-1 min-w-0">
                    <FontAwesomeIcon
                        icon={faMagnifyingGlass}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.85rem] text-texto-suave"
                    />
                    <input
                        type="search"
                        aria-label="Buscar pedidos"
                        value={termoBusca}
                        onChange={(evento) => setTermoBusca(evento.target.value)}
                        placeholder="Buscar por #ID, cliente, e-mail, cupom ou produto..."
                        className="w-full min-h-10 pl-9 pr-9 py-2 rounded-lg border border-borda bg-white text-[14px] font-[inherit] text-texto-item focus:outline-none focus:border-botao-destaque [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                    />
                    {termoBusca.length > 0 && (
                        <button
                            type="button"
                            aria-label="Limpar busca de pedidos"
                            onClick={() => setTermoBusca("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full border-0 bg-transparent text-texto-suave cursor-pointer hover:bg-superficie-quente"
                        >
                            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                        </button>
                    )}
                </div>

                <select
                    aria-label="Filtrar por status de pagamento"
                    value={filtroPagamento}
                    onChange={(evento) =>
                        setFiltroPagamento(evento.target.value as FiltroStatusPagamento)
                    }
                    className="min-h-10 rounded-lg border border-borda bg-white px-3 py-2 text-[14px] font-[inherit] text-texto-item cursor-pointer"
                >
                    <option value="TODOS">Pagamento: Todos</option>
                    <option value="PAGO">Pago</option>
                    <option value="PENDENTE">Pendente</option>
                    <option value="CANCELADO">Cancelado</option>
                </select>

                <select
                    aria-label="Filtrar por status de entrega"
                    value={filtroEntrega}
                    onChange={(evento) =>
                        setFiltroEntrega(evento.target.value as FiltroStatusEntrega)
                    }
                    className="min-h-10 rounded-lg border border-borda bg-white px-3 py-2 text-[14px] font-[inherit] text-texto-item cursor-pointer"
                >
                    <option value="TODOS">Entrega: Todas</option>
                    {STATUS_ENTREGA_VALIDOS.map((status) => (
                        <option key={status} value={status}>
                            {INFORMACOES_STATUS_ENTREGA[status].rotulo}
                        </option>
                    ))}
                </select>
            </div>

            {/* Lista de pedidos */}
            {pedidosFiltrados.length === 0 ? (
                <div className="p-6 text-center bg-white [border:var(--bordaPadrao)] rounded-lg text-texto-suave text-[0.9rem]">
                    Nenhum pedido encontrado com os filtros selecionados.
                </div>
            ) : (
                <>
                    <div className="flex flex-col gap-3">
                        {pedidosVisiveis.map((pedido) => {
                        const badgePagamento = STATUS_PAGAMENTO_BADGE[pedido.status];
                        const infoEntrega = INFORMACOES_STATUS_ENTREGA[pedido.statusEntrega];
                        const statusSelecionado =
                            entregasLocais[pedido.id] ?? pedido.statusEntrega;
                        const houveAlteracaoEntrega = statusSelecionado !== pedido.statusEntrega;
                        const salvando = Boolean(salvandoPorPedido[pedido.id]);
                        const feedback = feedbackPorPedido[pedido.id];

                        return (
                            <article
                                key={pedido.id}
                                className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao flex flex-col gap-3"
                            >
                                <header className="flex flex-wrap items-start justify-between gap-2 pb-2.5 [border-bottom:var(--bordaPadrao)]">
                                    <div>
                                        <p className="font-bold text-texto-item">
                                            Pedido #{pedido.id}
                                        </p>
                                        <p className="text-[0.8rem] text-texto-suave">
                                            {formatarData(new Date(pedido.criadoEmIso))} ·{" "}
                                            <strong className="text-texto-item">
                                                {pedido.clienteNome}
                                            </strong>{" "}
                                            ({pedido.clienteEmail})
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                            className={`px-2.5 py-1 text-[0.75rem] font-bold rounded-full ${badgePagamento.classes}`}
                                        >
                                            {badgePagamento.rotulo}
                                        </span>
                                        {pedido.status === "PAGO" && (
                                            <span
                                                className={`px-2.5 py-1 text-[0.75rem] font-bold rounded-full ${infoEntrega.classesBadge}`}
                                            >
                                                {infoEntrega.rotulo}
                                            </span>
                                        )}
                                    </div>
                                </header>

                                <ul className="flex flex-col divide-y divide-borda/50 list-none">
                                    {pedido.itens.map((item) => (
                                        <li
                                            key={item.produtoId}
                                            className="flex items-center justify-between gap-3 py-1.5 text-[0.85rem]"
                                        >
                                            <span className="text-texto-item">
                                                {item.nomeProduto}{" "}
                                                <span className="text-texto-suave">
                                                    (x{item.quantidade})
                                                </span>
                                            </span>
                                            <strong className="text-texto-item shrink-0">
                                                {formatarValor(
                                                    (item.precoUnidadeCentavos * item.quantidade) /
                                                        100
                                                )}
                                            </strong>
                                        </li>
                                    ))}
                                </ul>

                                <footer className="flex flex-col md:flex-row md:items-end justify-between gap-3 pt-2.5 [border-top:var(--bordaPadrao)]">
                                    <div className="text-[0.82rem] text-texto-suave flex flex-col gap-0.5">
                                        {pedido.cidadeEntrega && pedido.ufEntrega && (
                                            <p>
                                                Entrega: {pedido.cidadeEntrega} -{" "}
                                                {pedido.ufEntrega}
                                                {pedido.cepEntrega
                                                    ? ` (CEP ${formatarCep(pedido.cepEntrega)})`
                                                    : ""}{" "}
                                                · Frete:{" "}
                                                {pedido.freteCentavos === 0
                                                    ? "Grátis"
                                                    : formatarValor(pedido.freteCentavos / 100)}
                                            </p>
                                        )}
                                        {pedido.codigoCupom && pedido.descontoCupomCentavos > 0 && (
                                            <p className="font-semibold text-[#166534]">
                                                Cupom {pedido.codigoCupom}: -
                                                {formatarValor(pedido.descontoCupomCentavos / 100)}
                                            </p>
                                        )}
                                        <p className="text-[0.95rem] font-bold text-texto-item">
                                            Total: {formatarValor(pedido.totalCentavos / 100)}
                                        </p>
                                    </div>

                                    {pedido.status === "PAGO" && (
                                        <div className="flex flex-col items-stretch md:items-end gap-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <label
                                                    htmlFor={`entrega-pedido-${pedido.id}`}
                                                    className="text-[0.8rem] font-semibold text-texto-item"
                                                >
                                                    Entrega:
                                                </label>
                                                <select
                                                    id={`entrega-pedido-${pedido.id}`}
                                                    aria-label={`Status de entrega do pedido ${pedido.id}`}
                                                    value={statusSelecionado}
                                                    disabled={salvando}
                                                    onChange={(evento) =>
                                                        setEntregasLocais((anterior) => ({
                                                            ...anterior,
                                                            [pedido.id]: evento.target
                                                                .value as StatusEntrega,
                                                        }))
                                                    }
                                                    className="min-h-9 rounded-lg border border-borda bg-white px-2.5 py-1.5 text-[0.82rem] font-[inherit] text-texto-item cursor-pointer"
                                                >
                                                    {STATUS_ENTREGA_VALIDOS.map((status) => (
                                                        <option key={status} value={status}>
                                                            {
                                                                INFORMACOES_STATUS_ENTREGA[status]
                                                                    .rotulo
                                                            }
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    disabled={!houveAlteracaoEntrega || salvando}
                                                    onClick={() => salvarEntrega(pedido)}
                                                    className="px-3.5 py-2 text-[0.8rem] font-semibold font-[inherit] text-white bg-botao-destaque border-0 rounded-lg cursor-pointer hover:bg-destaque-hover disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {salvando ? "Salvando..." : "Atualizar"}
                                                </button>
                                            </div>
                                            {feedback && (
                                                <p
                                                    role={
                                                        feedback.tipo === "erro"
                                                            ? "alert"
                                                            : "status"
                                                    }
                                                    className={`text-[0.78rem] font-medium ${
                                                        feedback.tipo === "erro"
                                                            ? "text-[#b91c1c]"
                                                            : "text-[#166534]"
                                                    }`}
                                                >
                                                    {feedback.mensagem}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </footer>
                            </article>
                        );
                    })}
                    </div>
                    <BotaoCarregarMais
                        exibidos={pedidosVisiveis.length}
                        total={pedidosFiltrados.length}
                        rotuloSingular="pedido"
                        rotuloPlural="pedidos"
                        aoCarregarMais={() =>
                            setPaginacao({
                                chave: chavePaginacao,
                                quantidade: quantidadeVisivel + PEDIDOS_POR_PAGINA,
                            })
                        }
                    />
                </>
            )}

            <Botao
                className={CLASSES_BOTAO_CADASTRO}
                conteudo="Voltar"
                onClick={() => router.push("/admin")}
            />
        </div>
    );
}
