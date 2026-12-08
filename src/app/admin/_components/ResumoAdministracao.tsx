import Link from "next/link";
import { connection } from "next/server";

import { AvisoDeErro } from "@/components/AvisoDeErro";
import { buscarResumoAdministracao } from "@/lib/dados/admin-pedidos";
import { LIMITE_ESTOQUE_BAIXO } from "@/lib/utils/entrega";
import { formatarValor } from "@/lib/utils/formatar";

export async function ResumoAdministracao() {
    await connection();

    const resumo = await buscarResumoAdministracao().catch((erro) => {
        console.error("Erro ao carregar resumo administrativo:", erro);
        return null;
    });

    if (resumo === null) {
        return (
            <div className="px-[15px] mb-4">
                <AvisoDeErro mensagem="Não foi possível carregar o resumo da loja agora." />
            </div>
        );
    }

    const totalEsgotados = resumo.produtosEstoqueBaixo.filter(
        (produto) => produto.estoque === 0
    ).length;

    return (
        <section
            aria-label="Resumo da loja"
            className="flex flex-col gap-4 px-[15px] mb-5"
        >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao">
                    <p className="text-[0.8rem] font-semibold text-texto-suave">
                        Faturamento (últimos 30 dias)
                    </p>
                    <p className="mt-1 text-[1.45rem] font-bold text-texto-item">
                        {formatarValor(resumo.faturamentoUltimos30DiasCentavos / 100)}
                    </p>
                    <p className="mt-1 text-[0.78rem] text-texto-suave">
                        Total geral:{" "}
                        <strong className="text-texto-item">
                            {formatarValor(resumo.faturamentoTotalCentavos / 100)}
                        </strong>{" "}
                        ({resumo.totalPedidosPagos}{" "}
                        {resumo.totalPedidosPagos === 1 ? "pedido pago" : "pedidos pagos"})
                    </p>
                </div>

                <div className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao flex flex-col justify-between">
                    <div>
                        <p className="text-[0.8rem] font-semibold text-texto-suave">
                            Entregas em andamento
                        </p>
                        <p className="mt-1 text-[1.45rem] font-bold text-texto-item">
                            {resumo.pedidosAguardandoEntrega}
                        </p>
                        <p className="mt-1 text-[0.78rem] text-texto-suave">
                            {resumo.pedidosAguardandoEntrega === 1
                                ? "Pedido pago ainda não entregue"
                                : "Pedidos pagos ainda não entregues"}
                        </p>
                    </div>
                    <Link
                        href="/admin/pedidos"
                        className="mt-2 inline-block text-[0.8rem] font-semibold text-botao-destaque no-underline hover:underline"
                    >
                        Gerenciar pedidos →
                    </Link>
                </div>

                <div className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao flex flex-col justify-between">
                    <div>
                        <p className="text-[0.8rem] font-semibold text-texto-suave">
                            Alertas de estoque (≤ {LIMITE_ESTOQUE_BAIXO} un.)
                        </p>
                        <p
                            className={`mt-1 text-[1.45rem] font-bold ${
                                resumo.produtosEstoqueBaixo.length > 0
                                    ? "text-[#b91c1c]"
                                    : "text-[#166534]"
                            }`}
                        >
                            {resumo.produtosEstoqueBaixo.length}
                        </p>
                        <p className="mt-1 text-[0.78rem] text-texto-suave">
                            {resumo.produtosEstoqueBaixo.length === 0
                                ? "Todos os produtos ativos com estoque ok"
                                : `${totalEsgotados} esgotado(s) · ${
                                      resumo.produtosEstoqueBaixo.length - totalEsgotados
                                  } com estoque baixo`}
                        </p>
                    </div>
                    {resumo.produtosEstoqueBaixo.length > 0 && (
                        <Link
                            href="/admin/editar-produto"
                            className="mt-2 inline-block text-[0.8rem] font-semibold text-botao-destaque no-underline hover:underline"
                        >
                            Repor estoque →
                        </Link>
                    )}
                </div>
            </div>

            {resumo.produtosEstoqueBaixo.length > 0 && (
                <div className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <h2 className="text-[0.95rem] font-bold text-texto-item">
                            Produtos precisando de reposição
                        </h2>
                        <Link
                            href="/admin/editar-produto"
                            className="text-[0.8rem] font-semibold text-botao-destaque no-underline hover:underline"
                        >
                            Editar produtos
                        </Link>
                    </div>
                    <ul className="flex flex-col divide-y divide-borda/60 list-none max-h-[210px] overflow-y-auto">
                        {resumo.produtosEstoqueBaixo.map((produto) => {
                            const esgotado = produto.estoque === 0;
                            return (
                                <li
                                    key={produto.id}
                                    className="flex items-center justify-between gap-3 py-2 text-[0.85rem]"
                                >
                                    <span className="text-texto-item font-medium truncate">
                                        {produto.nome}
                                    </span>
                                    <span
                                        className={`shrink-0 px-2.5 py-0.5 text-[0.75rem] font-bold rounded-full ${
                                            esgotado
                                                ? "text-[#991b1b] bg-[#fee2e2]"
                                                : "text-[#854d0e] bg-[#fef9c3]"
                                        }`}
                                    >
                                        {esgotado
                                            ? "Esgotado"
                                            : `${produto.estoque} ${
                                                  produto.estoque === 1 ? "un." : "uns."
                                              }`}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </section>
    );
}
