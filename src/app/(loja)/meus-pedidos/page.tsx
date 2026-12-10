import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@clerk/nextjs/server";

import { AvisoDeErro } from "@/components/AvisoDeErro";
import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";
import { prisma } from "@/lib/prisma";

import {
    ListaPedidosCliente,
    type PedidoClienteSerializado,
} from "./_components/ListaPedidosCliente";
import { SkeletonMeusPedidos } from "./_components/SkeletonMeusPedidos";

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
    // connection() libera Date.now() no Next.js 16; pendentes com mais de 24h ficam ocultos pois a sessão do Stripe já expirou.
    await connection();

    const { userId: idUsuarioClerk } = await auth();
    if (!idUsuarioClerk) redirect("/login");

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

    const pedidosSerializados: PedidoClienteSerializado[] = pedidosDoUsuario.map((pedido) => ({
        id: pedido.id,
        status: pedido.status,
        statusEntrega: pedido.status_entrega,
        totalCentavos: pedido.total_centavos,
        freteCentavos: pedido.frete_centavos,
        descontoCupomCentavos: pedido.desconto_cupom_centavos,
        codigoCupom: pedido.codigo_cupom,
        cidadeEntrega: pedido.cidade_entrega,
        ufEntrega: pedido.uf_entrega,
        criadoEmIso: pedido.criado_em.toISOString(),
        itens: pedido.itens_pedido.map((itemPedido) => ({
            produtoId: itemPedido.produto_id,
            nomeProduto: itemPedido.produto.nome,
            quantidade: itemPedido.quantidade,
            precoUnidadeCentavos: itemPedido.preco_unidade,
        })),
    }));

    return <ListaPedidosCliente pedidos={pedidosSerializados} />;
}